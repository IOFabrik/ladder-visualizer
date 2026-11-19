import { SaxesParser } from 'saxes';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PINS = Object.freeze({ samples: 'a91dbe8f69107fe4e4e2cff5febca812312a33c1', producer: '923a9675a53637515c8a5088ff7eed41a9b3eb82',
  producerDll: 'c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c' });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
export const writeCorpusJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
const pointer = key => String(key).replaceAll('~', '~0').replaceAll('/', '~1');
const ownKeys = value => Object.getOwnPropertyNames(value).filter(key => !Array.isArray(value) || key !== 'length');
const ownProperties = value => Object.fromEntries(ownKeys(value).map(key => [key, value[key]]));

/** Stream unambiguous type tags for hashing; equality never uses a digest shortcut. */
function digest(value, replacements = new Map()) {
  const state = createHash('sha256');
  let chunks = [], size = 0;
  const flush = () => { if (chunks.length) state.update(chunks.join('')); chunks = []; size = 0; };
  const emit = text => {
    if (text.length >= 65536) { flush(); state.update(text); return; }
    chunks.push(text); size += text.length; if (size >= 65536) flush();
  };
  const fields = object => {
    emit('{');
    for (const key of ownKeys(object).sort()) { visit(key); visit(object[key]); }
    emit('}');
  };
  const visit = item => {
    if (replacements.has(item)) item = replacements.get(item);
    if (item === undefined) { emit('u;'); return; }
    if (item === null) { emit('n;'); return; }
    const type = typeof item;
    if (type === 'string') { emit('s' + JSON.stringify(item) + ';'); return; }
    if (type === 'number') { emit('d' + (Object.is(item, -0) ? '-0' : String(item)) + ';'); return; }
    if (type === 'boolean' || type === 'bigint') { emit((type === 'boolean' ? 'b' : 'i') + String(item) + ';'); return; }
    if (type !== 'object') throw new Error(`Unsupported contract value: ${type}`);
    if (Array.isArray(item)) emit('a' + item.length + ';');
    else if (item instanceof Map) { emit('m['); for (const [key, value] of item) { visit(key); visit(value); } emit(']'); }
    else if (item instanceof Set) { emit('e['); for (const value of item) visit(value); emit(']'); }
    else if (item instanceof Date) emit('t' + String(item.getTime()) + ';');
    else if (Object.prototype.toString.call(item) === '[object Object]') emit('o');
    else throw new Error('Unsupported contract object');
    fields(item);
  };
  visit(value); flush(); return state.digest('hex');
}
function resultContract(result) {
  return Object.fromEntries(ownKeys(result).filter(key => key !== 'parseTimeMs').map(key => [key, result[key]]));
}
function differences(actual, expected, path = '', found = [], replacements) {
  if (replacements?.actual?.has(actual)) actual = replacements.actual.get(actual);
  if (replacements?.expected?.has(expected)) expected = replacements.expected.get(expected);
  const strict = replacements?.strictCoverage && (path === '/coverage' || path.startsWith('/coverage/'));
  if (Object.is(actual, expected) && !(strict && actual !== null && typeof actual === 'object')) return found;
  const kind = value => value === null ? 'null' : typeof value !== 'object' ? typeof value
    : Array.isArray(value) ? 'array' : Object.prototype.toString.call(value);
  const actualKind = kind(actual), expectedKind = kind(expected);
  if (actualKind !== expectedKind || actual === null || expected === null || typeof actual !== 'object') {
    found.push({ path: path || '/', actual, expected }); return found;
  }
  if (strict && Object.getPrototypeOf(actual) !== Object.getPrototypeOf(expected)) {
    found.push({ path: `${path}/$prototype`, actual: Object.getPrototypeOf(actual), expected: Object.getPrototypeOf(expected) }); return found;
  }
  if (Array.isArray(actual) && actual.length !== expected.length) found.push({ path: path || '/', actualLength: actual.length, expectedLength: expected.length });
  if (actual instanceof Map) differences([...actual], [...expected], `${path}/$map`, found, replacements);
  if (actual instanceof Set) differences([...actual], [...expected], `${path}/$set`, found, replacements);
  if (actual instanceof Date && !Object.is(actual.getTime(), expected.getTime())) found.push({ path: path || '/', actual, expected });
  const keys = value => strict ? Reflect.ownKeys(value) : ownKeys(value);
  for (const key of new Set([...keys(actual), ...keys(expected)])) {
    const next = `${path}/${pointer(key)}`;
    if (!Object.hasOwn(actual, key) || !Object.hasOwn(expected, key)) found.push({ path: next, actual: actual[key], expected: expected[key], missing: !Object.hasOwn(actual, key) ? 'actual' : 'expected' });
    else {
      if (strict) {
        const left = Object.getOwnPropertyDescriptor(actual, key), right = Object.getOwnPropertyDescriptor(expected, key);
        if (Object.hasOwn(left, 'value') !== Object.hasOwn(right, 'value')) {
          found.push({ path: `${next}/$descriptor`, actual: Object.hasOwn(left, 'value') ? 'data' : 'accessor', expected: Object.hasOwn(right, 'value') ? 'data' : 'accessor' }); continue;
        }
        for (const field of ['enumerable', 'configurable', 'writable', 'get', 'set']) {
          if (!Object.is(left[field], right[field])) found.push({ path: `${next}/$descriptor/${field}`, actual: left[field], expected: right[field] });
        }
      }
      try { differences(actual[key], expected[key], next, found, replacements); }
      catch (error) { if (!strict) throw error; found.push({ path: next, reason: 'Coverage property could not be inspected' }); }
    }
  }
  return found;
}
function mismatch(project, found) {
  const error = new Error(`${project}: document parity failed at ${found.map(item => item.path).join(', ')}`);
  error.differences = found; return error;
}
export function assertDocumentParity(actual, expected, project = 'project', replacements) {
  const projected = resultContract(actual), native = resultContract(expected);
  const found = differences(projected, native, '', [], replacements);
  if (found.length) throw mismatch(project, found);
  return { equal: true, digest: digest(projected, replacements?.actual) };
}

/** Independent SAX positions refer to the untouched UTF-16 input, including BOM/CRLF. */
function xmlEvidence(text) {
  const parser = new SaxesParser({ xmlns: true }), elements = new Map();
  const stack = [{ sourcePath: '', counts: new Map(), children: [], signature: { content: [] } }];
  const flushContent = entry => {
    if (entry.pendingText && (entry.preserveSpace || entry.pendingText.trim())) entry.signature.content.push({ text: entry.pendingText });
    entry.pendingText = '';
  };
  let start;
  parser.on('error', error => { throw error; });
  parser.on('opentagstart', () => { start = text.lastIndexOf('<', parser.position - 1); });
  parser.on('opentag', tag => {
    const parent = stack[stack.length - 1], count = (parent.counts.get(tag.name) ?? 0) + 1;
    flushContent(parent);
    parent.counts.set(tag.name, count);
    const sourcePath = parent.sourcePath ? `${parent.sourcePath}/${tag.name}[${count}]` : `/${tag.name}`;
    const space = tag.attributes['xml:space']?.value;
    const entry = { sourcePath, name: tag.name, startOffset: start, openEnd: parser.position, selfClosing: tag.isSelfClosing, counts: new Map(), children: [],
      preserveSpace: space === undefined ? parent.preserveSpace : space === 'preserve',
      signature: { name: tag.name, attributes: Object.fromEntries(Object.entries(tag.attributes).map(([name, value]) => [name, value.value])), content: [] } };
    parent.children.push(entry); parent.signature.content.push(entry.signature); stack.push(entry); elements.set(sourcePath, entry);
  });
  parser.on('text', text => { const entry = stack[stack.length - 1]; entry.pendingText = (entry.pendingText ?? '') + text; });
  for (const event of ['cdata', 'comment', 'processinginstruction']) parser.on(event, value => {
    const entry = stack[stack.length - 1]; flushContent(entry); entry.signature.content.push({ [event]: value });
  });
  parser.on('closetag', () => {
    const entry = stack.pop(); flushContent(entry);
    entry.endOffset = parser.position;
    entry.closeStart = entry.selfClosing ? entry.openEnd : text.lastIndexOf('</', parser.position - 1);
    entry.text = text.slice(entry.startOffset, entry.endOffset);
  });
  parser.write(text).close();
  return elements;
}
function originalPayload(element, source) {
  const segments = [];
  const add = text => {
    const constructs = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>/g;
    let offset = 0;
    for (const match of text.matchAll(constructs)) {
      if (match.index > offset) segments.push({ value: text.slice(offset, match.index), cdata: false });
      if (match[1] !== undefined) segments.push({ value: match[1], cdata: true });
      offset = match.index + match[0].length;
    }
    if (offset < text.length) segments.push({ value: text.slice(offset), cdata: false });
  };
  let offset = element.openEnd;
  for (const child of element.children) { add(source.slice(offset, child.startOffset)); offset = child.endOffset; }
  add(source.slice(offset, element.closeStart));
  const first = segments.findIndex(row => row.cdata || row.value.trim());
  return first < 0 ? element.children.length ? '' : segments.map(row => row.value).join('') : segments.slice(first).map(row => row.value).join('');
}

/** Only proven physical representations differ; all remaining document fields stay strict. */
function previewProof({ project, revision, oracle, oracleText, files, requiredResources = [] }) {
  if (revision.diagnostics.length || !revision.parseResult.success || !oracle.success) throw new Error(`${project}: both supported parses must succeed without preview diagnostics`);
  const replacements = { actual: new Map(), expected: new Map() }, exceptions = [];
  const nativeEvidence = xmlEvidence(oracleText), physical = new Map();
  const evidence = path => {
    if (!physical.has(path)) {
      const bytes = files[path];
      if (bytes === undefined) throw new Error(`${project}: missing original ${path}`);
      const text = typeof bytes === 'string' ? bytes : new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
      physical.set(path, { text, elements: xmlEvidence(text) });
    }
    return physical.get(path);
  };
  const fail = path => { throw new Error(`${project}: physical source proof failed at ${path}`); };
  const resources = new Map(oracle.data.resources.map(row => [row.id, row]));
  const xmlFiles = revision.layout.entries.filter(row => /\.xml$/i.test(row.path));
  const locations = new Map();
  const rootNode = entry => [...evidence(entry.path).elements.values()][0];
  const choose = (candidates, path) => {
    if (candidates.length !== 1) fail(`${path}/independent-location`);
    return candidates[0];
  };
  const location = (filePath, sourcePath, logicalPath, resourceId) => ({ filePath, sourcePath, logicalPath, resourceId, derived: false });
  const checkQuery = (query, expected) => {
    const origins = revision.resolveSource(query), origin = Array.isArray(origins) ? origins[0] : undefined;
    if (!Array.isArray(origins) || origins.length !== 1 || !Object.hasOwn(origins, 0)
      || Reflect.ownKeys(origins).some(key => key !== '0' && key !== 'length') || !origin || typeof origin !== 'object'
      || Reflect.ownKeys(origin).length !== Object.keys(expected).length
      || Reflect.ownKeys(origin).some(key => typeof key !== 'string' || !Object.hasOwn(expected, key))
      || differences(origin, expected).length) fail(`${query}/origin`);
    return expected;
  };
  // Locate originals from native XML identities and physical routes, before
  // consulting the tested lookup. Ambiguous physical evidence is not a pass.
  const resourceOrigin = resource => {
    if (locations.has(resource.id)) return locations.get(resource.id);
    const native = nativeEvidence.get(resource.sourcePath);
    if (!native) fail(resource.sourcePath);
    let selected;
    if (resource.kind === 'controller') {
      selected = choose(xmlFiles.filter(entry => entry.role === 'skeleton').map(entry => ({ filePath: entry.path, node: evidence(entry.path).elements.get(resource.sourcePath) })).filter(row => row.node?.name === native.name), resource.sourcePath);
    } else if (resource.kind === 'routine') {
      const owner = resources.get(resource.ownerId), ownerLocation = owner && resourceOrigin(owner);
      if (!ownerLocation) fail(resource.sourcePath);
      const inline = evidence(ownerLocation.filePath).elements.get(ownerLocation.sourcePath + resource.sourcePath.slice(owner.sourcePath.length));
      if (inline?.name === native.name) selected = { filePath: ownerLocation.filePath, node: inline };
      else {
        const descriptor = revision.layout.entries.find(entry => entry.path === ownerLocation.filePath);
        selected = choose(xmlFiles.filter(entry => entry.role === 'routine' && entry.owner?.directory === descriptor?.owner?.directory)
          .map(entry => ({ filePath: entry.path, node: rootNode(entry) }))
          .filter(row => row.node.name === native.name && row.node.signature.attributes.Name === native.signature.attributes.Name
            && row.node.signature.attributes.Type === native.signature.attributes.Type), resource.sourcePath);
      }
    } else {
      const candidates = [];
      for (const entry of xmlFiles) {
        if (entry.role === 'skeleton') {
          for (const node of evidence(entry.path).elements.values()) {
            if (node.name === native.name && node.signature.attributes.Name === native.signature.attributes.Name
              && node.sourcePath.split('/').length === resource.sourcePath.split('/').length) candidates.push({ filePath: entry.path, node });
          }
        } else if (entry.role === 'descriptor' && entry.owner?.kind === resource.kind || entry.role === 'collection' && !['program', 'aoi'].includes(resource.kind)) {
          const node = rootNode(entry);
          if (node.name === native.name && node.signature.attributes.Name === native.signature.attributes.Name) candidates.push({ filePath: entry.path, node });
        }
      }
      selected = choose(candidates, resource.sourcePath);
    }
    if (selected.node.signature.attributes.Name !== native.signature.attributes.Name) fail(resource.sourcePath);
    const expected = location(selected.filePath, selected.node.sourcePath, resource.sourcePath, resource.id);
    checkQuery(resource.id, expected); locations.set(resource.id, expected); return expected;
  };
  for (const resource of revision.parseResult.data.resources) {
    if (resource.kind !== 'routine' || resource.data.type !== 'SFC') continue;
    const other = resources.get(resource.id);
    if (!other || other.kind !== 'routine' || other.data.type !== 'SFC') fail(resource.sourcePath);
    const origin = resourceOrigin(other), file = evidence(origin.filePath), element = file.elements.get(origin.sourcePath), nativeElement = nativeEvidence.get(other.sourcePath);
    const check = (raw, captured, path) => {
      if (!raw || Object.prototype.toString.call(raw) !== '[object Object]' || Object.getOwnPropertySymbols(raw).length
        || captured?.name !== 'Routine' || raw.format !== 'xml') fail(path);
      for (const field of ['sourcePath', 'text', 'startOffset', 'endOffset']) if (raw[field] !== captured[field]) fail(`${path}/rawSource/${field}`);
    };
    check(resource.data.rawSource, element, resource.sourcePath); check(other.data.rawSource, nativeElement, other.sourcePath);
    if (differences(element.signature, nativeElement.signature).length) fail(`${resource.sourcePath}/rawSource/binding`);
    const marker = raw => ({ ...ownProperties(raw), sourcePath: resource.sourcePath, text: { physicalXml: 'verified' }, startOffset: { physicalXml: 'verified' }, endOffset: { physicalXml: 'verified' } });
    replacements.actual.set(resource.data.rawSource, marker(resource.data.rawSource)); replacements.expected.set(other.data.rawSource, marker(other.data.rawSource));
    const proof = (raw, filePath) => ({ ...(filePath ? { filePath } : {}), sourcePath: raw.sourcePath, startOffset: raw.startOffset, endOffset: raw.endOffset, textSha256: hash(raw.text) });
    exceptions.push({ kind: 'physical-sfc-source', resourceId: resource.id, ownerId: resource.ownerId, bindingSha256: digest(element.signature), actual: proof(resource.data.rawSource, origin.filePath), oracle: proof(other.data.rawSource) });
  }
  for (const item of revision.parseResult.data.encodedData) {
    if (!item || Object.prototype.toString.call(item) !== '[object Object]' || Object.getOwnPropertySymbols(item).length) fail('/data/encodedData');
    const other = oracle.data.encodedData.find(row => row.sourcePath === item.sourcePath), nativeElement = other && nativeEvidence.get(other.sourcePath);
    const owner = other && oracle.data.resources.filter(row => other.sourcePath.startsWith(`${row.sourcePath}/`)).sort((a, b) => b.sourcePath.length - a.sourcePath.length)[0];
    if (!other || !owner || nativeElement?.name !== 'EncodedData') fail(item.sourcePath);
    const ownerLocation = resourceOrigin(owner), containerPath = ownerLocation.sourcePath + other.containerPath.slice(owner.sourcePath.length);
    const containerNode = evidence(ownerLocation.filePath).elements.get(containerPath);
    if (!containerNode) fail(other.containerPath);
    checkQuery(other.containerPath, location(ownerLocation.filePath, containerPath, other.containerPath, owner.id));
    let selected;
    const inline = evidence(ownerLocation.filePath).elements.get(containerPath + other.sourcePath.slice(other.containerPath.length));
    if (inline?.name === 'EncodedData') selected = { filePath: ownerLocation.filePath, node: inline };
    else {
      const collection = /\/([^/]+)\[1\]$/.exec(other.containerPath)?.[1];
      const descriptor = revision.layout.entries.find(entry => entry.path === ownerLocation.filePath);
      selected = choose(xmlFiles.filter(entry => entry.collection === collection && (owner.kind === 'controller'
        ? !entry.owner || entry.role === 'descriptor' : entry.owner?.kind === owner.kind && entry.owner?.directory === descriptor?.owner?.directory))
        .map(entry => ({ filePath: entry.path, node: rootNode(entry) }))
        .filter(row => row.node.name === 'EncodedData' && !differences(row.node.signature, nativeElement.signature).length), other.sourcePath);
    }
    const origin = checkQuery(other.sourcePath, location(selected.filePath, selected.node.sourcePath, other.sourcePath, owner.id));
    const file = evidence(origin.filePath), actualElement = selected.node;
    if (originalPayload(actualElement, file.text) !== item.payload || originalPayload(nativeElement, oracleText) !== other.payload) fail(`${item.sourcePath}/payload`);
    if (differences(actualElement.signature, nativeElement.signature).length) fail(`${item.sourcePath}/binding`);
    if (item.payload !== other.payload) {
      const lf = text => text.replace(/\r\n?/g, '\n');
      if (lf(item.payload) !== lf(other.payload)) fail(`${item.sourcePath}/payload`);
      replacements.actual.set(item, { ...ownProperties(item), payload: lf(item.payload) }); replacements.expected.set(other, { ...ownProperties(other), payload: lf(other.payload) });
      exceptions.push({ kind: 'encoded-payload-newlines', sourcePath: item.sourcePath, ownerId: owner.id, filePath: origin.filePath,
        actualSha256: hash(item.payload), oracleSha256: hash(other.payload), canonicalSha256: hash(lf(item.payload)) });
    }
  }
  for (const id of requiredResources) {
    const resource = resources.get(id); if (!resource) fail(id); resourceOrigin(resource);
  }
  const report = { ...assertDocumentParity(revision.parseResult, oracle, project, replacements), exceptions };
  return { report, replacements, locations };
}
export function assertPreviewParity(options) { return previewProof(options).report; }

const comparePaths = (left, right) => left < right ? -1 : left > right ? 1 : 0;
const metadataPaths = new Set(['MANIFEST.JSON', '.GITATTRIBUTES']);
/** Independent complete-byte oracle; manifests are evidence, never a substitute for bytes. */
export function expectedByteChanges(previous, current) {
  const projectFiles = [], metadataFiles = [];
  const state = bytes => bytes === undefined ? { state: 'absent' } : { state: 'captured', sizeBytes: bytes.byteLength };
  for (const path of [...new Set([...Object.keys(previous), ...Object.keys(current)])].sort(comparePaths)) {
    const old = previous[path], next = current[path];
    if (old !== undefined && next !== undefined && old.byteLength === next.byteLength && old.every((value, index) => value === next[index])) continue;
    const row = { path, previous: state(old), current: state(next), kind: old === undefined ? 'added' : next === undefined ? 'removed' : 'modified' };
    (metadataPaths.has(path.toUpperCase()) ? metadataFiles : projectFiles).push(row);
  }
  return { projectFiles, metadataFiles, unavailable: [], diagnostics: [], source: { status: projectFiles.length || metadataFiles.length ? 'different' : 'identical', fidelity: 'bytes' } };
}

/** Copy bytes, never link payloads that a controlled revision will edit. */
export function copyPreviewRevision(input, output) {
  output = assertEvidenceOutput(output, input);
  mkdirSync(output, { recursive: true });
  if (readdirSync(output).length) throw new Error(`Revision output must be empty: ${output}`);
  const files = walkPreviewFiles(input), copies = [];
  for (const path of Object.keys(files)) {
    const original = join(input, path), destination = join(output, path);
    mkdirSync(dirname(destination), { recursive: true }); copyFileSync(original, destination);
    const before = statSync(original), after = statSync(destination);
    if (before.dev === after.dev && before.ino === after.ino) throw new Error(`Revision copy aliases original: ${path}`);
    if (!readFileSync(destination).equals(files[path])) throw new Error(`Revision copy differs: ${path}`);
    copies.push({ path, original: { device: before.dev, inode: before.ino }, copy: { device: after.dev, inode: after.ino } });
  }
  return copies;
}

/** A deterministic test revision keeps the original source provenance and refreshes payload inventory. */
export function editControllerDescription(original) {
  const files = Object.fromEntries(Object.entries(original).map(([path, bytes]) => [path, new Uint8Array(bytes)]));
  const path = 'RSLogix5000Content/RSLogix5000Content.xml';
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(files[path]);
  const elements = xmlEvidence(text), controller = elements.get('/RSLogix5000Content/Controller[1]');
  if (!controller || controller.selfClosing) throw new Error('Controlled revision requires a nonempty Controller skeleton');
  const description = controller.children.find(node => node.name === 'Description');
  const replacement = '<![CDATA[Comparison corpus authored controller description revision.]]>';
  let next;
  if (!description) next = text.slice(0, controller.openEnd) + '<Description>' + replacement + '</Description>' + text.slice(controller.openEnd);
  else if (description.selfClosing) next = text.slice(0, description.openEnd - 2) + '>' + replacement + '</Description>' + text.slice(description.endOffset);
  else {
    let inserted = false;
    const replace = value => {
      if (inserted) return ''; inserted = true; return replacement;
    };
    // Replace direct text/CDATA only. Comments, PIs, child elements and the
    // original wrapper/encoding/BOM remain byte-for-byte outside that edit.
    const gap = value => {
      let result = '', offset = 0;
      const ordinary = value => value.trim() ? value.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, before, content, after) => before + replace(content) + after) : value;
      for (const match of value.matchAll(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>/g)) {
        result += ordinary(value.slice(offset, match.index));
        result += match[1] === undefined ? match[0] : replace(match[1]); offset = match.index + match[0].length;
      }
      return result + ordinary(value.slice(offset));
    };
    let content = '', offset = description.openEnd;
    for (const child of description.children) { content += gap(text.slice(offset, child.startOffset)) + text.slice(child.startOffset, child.endOffset); offset = child.endOffset; }
    content += gap(text.slice(offset, description.closeStart));
    if (!inserted) content = replacement + content;
    next = text.slice(0, description.openEnd) + content + text.slice(description.closeStart);
  }
  if (next === text) throw new Error('Controlled controller description must change');
  files[path] = new TextEncoder().encode(next);
  const manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(files['manifest.json']));
  manifest.fixture = { ...manifest.fixture, testGenerated: true };
  manifest.files = Object.keys(files).filter(path => path !== 'manifest.json').sort(comparePaths)
    .map(path => ({ path, sizeBytes: files[path].byteLength, sha256: hash(files[path]) }));
  files['manifest.json'] = new TextEncoder().encode(JSON.stringify(manifest, null, 2) + '\n');
  return files;
}

const sourceTextLimit = { code: 'SOURCE_TEXT_ONLY', message: 'Original source comparison preserves decoded text. It does not compare bytes, decode protected content or certify project equivalence.' };
const routineDiffs = typed => [...typed?.programs ?? [], ...typed?.aois ?? []].flatMap(owner => owner.routineDiffs ?? []);
function exactOrigins(revision, query, expected, project) {
  const actual = revision.resolveSource(query);
  const ordinary = value => value && typeof value === 'object' && Reflect.ownKeys(value).every(key => typeof key === 'string');
  if (!Array.isArray(actual) || Reflect.ownKeys(actual).some(key => key !== 'length' && !Object.hasOwn(expected, key))
    || actual.some(value => !ordinary(value)) || differences(actual, expected).length) {
    throw mismatch(project, [{ path: `/origins/${pointer(typeof query === 'string' ? query : JSON.stringify(query))}`, actual, expected }]);
  }
}

/** Native parity for the corpus's zero-or-one physical PLC subject scenarios.
 * Expected file scope comes from independent bytes. Native typed changes come
 * from complete native exports, never the production scoping implementation.
 */
export function assertPreviewComparisonParity({ project, previous, current, previousFiles, currentFiles, oracle, comparison, expected }) {
  if (oracle.oldRevision?.state !== 'present' || oracle.newRevision?.state !== 'present') throw new Error(`${project}: native comparison requires two retained /revisions`);
  const nativeLimits = oracle.coverage?.limits;
  let wrapperCount = 0;
  if (Array.isArray(nativeLimits)) for (let index = 0; index < nativeLimits.length; index++) if (nativeLimits[index]?.code === 'SOURCE_TEXT_ONLY') wrapperCount++;
  if (!Array.isArray(nativeLimits) || !Object.hasOwn(nativeLimits, 1) || wrapperCount !== 1
    || differences(nativeLimits[1], sourceTextLimit, '/coverage/limits/1', [], { strictCoverage: true }).length) throw new Error(`${project}: invalid /coverage/limits/SOURCE_TEXT_ONLY wrapper evidence`);
  // Remove precisely one index, retaining other own fields and sparse shape.
  const limits = new Array(nativeLimits.length - 1);
  Object.setPrototypeOf(limits, Object.getPrototypeOf(nativeLimits));
  const descriptors = Object.getOwnPropertyDescriptors(nativeLimits);
  for (const key of Reflect.ownKeys(descriptors)) {
    if (key === '1' || key === 'length') continue;
    const index = typeof key === 'string' ? Number(key) : NaN;
    const isIndex = Number.isInteger(index) && index >= 0 && index < nativeLimits.length && String(index) === key;
    Object.defineProperty(limits, isIndex && index > 1 ? String(index - 1) : key, descriptors[key]);
  }
  Object.defineProperty(limits, 'length', { ...descriptors.length, value: nativeLimits.length - 1 });
  const bytes = expectedByteChanges(previousFiles, currentFiles);
  if (bytes.projectFiles.length > 1) throw new Error(`${project}: native corpus parity requires an independently specified single PLC subject`);
  if (!Array.isArray(comparison.subjects) || comparison.subjects.length !== bytes.projectFiles.length) {
    throw mismatch(project, [{ path: '/subjects', actual: comparison.subjects, expected: bytes.projectFiles }]);
  }
  const subject = comparison.subjects[0];
  // The controlled scenarios have at most one changed PLC file. Changed native
  // edit records belong to that file; unchanged variants remain in each full
  // old/new routine model rather than becoming additional change records.
  const changedEdits = routine => ({ ...routine, propertyChanges: routine.propertyChanges,
    rungDiffs: routine.rungDiffs, stDiff: routine.stDiff, fbdDiff: routine.fbdDiff,
    editComparisons: routine.editComparisons?.filter(edit => edit.state !== 'unchanged') });
  const nativeTyped = oracle.typed && { ...oracle.typed,
    programs: oracle.typed.programs.map(program => ({ ...program, routineDiffs: program.routineDiffs.map(changedEdits),
      parameterDiffs: program.parameterDiffs, localTagDiffs: program.localTagDiffs })),
    aois: oracle.typed.aois.map(aoi => ({ ...aoi, ...(aoi.routineDiffs ? { routineDiffs: aoi.routineDiffs.map(changedEdits) } : {}) })),
  };
  const nativeDiffs = routineDiffs(nativeTyped), actualDiffs = routineDiffs(subject?.typed);
  const nativeSides = [oracle.oldRevision, oracle.newRevision], previews = [previous, current], allFiles = [previousFiles, currentFiles];
  const sideResources = nativeSides.map(side => new Map(side.parseResult.data.resources.map(resource => [resource.data, resource])));
  const required = sideResources.map((index, side) => nativeDiffs.map(diff => index.get(side ? diff.newRoutine : diff.oldRoutine)?.id).filter(Boolean));
  const proofs = previews.map((revision, side) => previewProof({ project: `${project}/${side ? 'current' : 'previous'}`, revision,
    oracle: nativeSides[side].parseResult, oracleText: nativeSides[side].source, files: allFiles[side], requiredResources: required[side] }));
  const replacements = { actual: new Map(), expected: new Map([[nativeLimits, limits]]), strictCoverage: true };
  for (const proof of proofs) for (const side of ['actual', 'expected']) for (const [key, value] of proof.replacements[side]) replacements[side].set(key, value);
  const nativeAffected = nativeDiffs.map(diff => {
    const result = { diff };
    for (const [side, label] of ['previous', 'current'].entries()) {
      const routine = sideResources[side].get(side ? diff.newRoutine : diff.oldRoutine);
      if (!routine) continue;
      const owner = nativeSides[side].parseResult.data.resources.find(resource => resource.id === routine.ownerId);
      if (!owner || !['program', 'aoi'].includes(owner.kind)) throw new Error(`${project}: native /affectedRoutines owner missing`);
      result[label] = { owner, routine };
    }
    return result;
  });
  const actualAffected = subject?.routines ?? [];
  if (!Array.isArray(actualAffected) || actualAffected.length !== nativeAffected.length) throw mismatch(project, [{ path: '/affectedRoutines', actual: actualAffected, expected: nativeAffected }]);
  for (const [index, affected] of actualAffected.entries()) {
    if (affected.diff !== actualDiffs[index]) throw new Error(`${project}: /affectedRoutines/${index}/diff is not the original typed diff`);
    for (const [side, label] of ['previous', 'current'].entries()) {
      const value = affected[label]; if (!value) continue;
      const resources = previews[side].parseResult.data.resources;
      if (!resources.includes(value.routine) || !resources.includes(value.owner) || value.routine.ownerId !== value.owner.id
        || value.routine.data !== (side ? affected.diff.newRoutine : affected.diff.oldRoutine)
        || !value.owner.data.routines.includes(value.routine.data)) throw new Error(`${project}: /affectedRoutines/${index}/${label} lost its original owner/resource wrappers`);
    }
  }
  assertDocumentParity({ files: comparison.metadataFiles, diagnostics: comparison.diagnostics },
    { files: bytes.metadataFiles.map(file => ({ path: file.path, status: file.kind })), diagnostics: bytes.diagnostics }, `${project}/metadata`);
  let report;
  if (subject) {
    const file = bytes.projectFiles[0];
    const changed = !!nativeTyped && !!(nativeTyped.controllerInfo.changes.length || nativeTyped.programs.length
      || nativeTyped.tags.length || nativeTyped.dataTypes.length || nativeTyped.aois.length || nativeTyped.modules.length || nativeTyped.tasks?.length);
    const actual = { typed: subject.typed, coverage: subject.coverage, affectedRoutines: actualAffected,
      file: subject.file, previous: { path: subject.previous.path, evidence: subject.previous.evidence },
      current: { path: subject.current.path, evidence: subject.current.evidence }, source: subject.source, state: subject.state };
    const native = { typed: nativeTyped, coverage: oracle.coverage, affectedRoutines: nativeAffected,
      file: { path: file.path, status: file.kind }, previous: { path: file.path, evidence: file.previous },
      current: { path: file.path, evidence: file.current }, source: { status: 'different', fidelity: 'bytes' }, state: changed ? 'changed' : 'source-only' };
    report = assertDocumentParity(actual, native, project, replacements);
  } else {
    const details = { controller: nativeTyped?.controllerInfo.changes ?? [], programs: nativeTyped?.programs ?? [],
      tags: nativeTyped?.tags ?? [], dataTypes: nativeTyped?.dataTypes ?? [], aois: nativeTyped?.aois ?? [], modules: nativeTyped?.modules ?? [], tasks: nativeTyped?.tasks ?? [] };
    assertDocumentParity(details, Object.fromEntries(Object.keys(details).map(key => [key, []])), `${project}/native-unchanged`);
    report = assertDocumentParity({ subjects: comparison.subjects }, { subjects: [] }, project);
  }
  if (expected) {
    assertDocumentParity({ projectFiles: bytes.projectFiles.map(row => row.path), metadataFiles: bytes.metadataFiles.map(row => row.path) },
      { projectFiles: expected.projectFiles, metadataFiles: expected.metadataFiles }, `${project}/fixture-byte-oracle`);
    if (expected.affected.length !== nativeAffected.length) throw new Error(`${project}: /fixture/affected length differs`);
    for (const [index, focus] of expected.affected.entries()) for (const [side, label] of ['previous', 'current'].entries()) {
      const resource = nativeAffected[index][label]?.routine, owner = nativeAffected[index][label]?.owner;
      if (!resource || owner.kind !== focus.kind || owner.data.name !== focus.owner || resource.data.name !== focus.name) throw new Error(`${project}: /fixture/affected/${index}/${label} native identity differs`);
      const origin = proofs[side].locations.get(resource.id);
      if (origin.filePath !== focus.xml) throw new Error(`${project}: /fixture/affected/${index}/${label}/filePath differs`);
      if (!focus.field) continue;
      let query, origins;
      if (focus.sidecar) {
        const mapping = nativeSides[side].parseResult.data.mappings.filter(row => row.resourceId === resource.id && row.field === focus.field);
        if (mapping.length !== 1) throw new Error(`${project}: /fixture/ST mapping ambiguous`);
        const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(allFiles[side][focus.sidecar]);
        const fieldIndex = Number(focus.field.split('.')[1]), value = resource.data.stContent[fieldIndex].text;
        if (text.split(/\r\n|\n/)[focus.line - 1] !== value) throw new Error(`${project}: /fixture/ST physical line differs`);
        query = { resourceId: resource.id, field: focus.field };
        origins = [{ filePath: focus.sidecar, sourcePath: `#L${focus.line}`, kind: 'structured-text', line: focus.line,
          ...(Object.hasOwn(focus, 'onlineEditType') ? { onlineEditType: focus.onlineEditType } : {}), logicalPath: mapping[0].sourcePath, resourceId: resource.id, derived: false, field: focus.field }];
      } else {
        let mappedResource = resource, field = focus.field;
        if (focus.field.startsWith('rungs.')) {
          const rung = resource.data.rungs[Number(focus.field.split('.')[1])];
          mappedResource = sideResources[side].get(rung); field = focus.field.split('.').slice(2).join('.');
        }
        const mappings = nativeSides[side].parseResult.data.mappings.filter(row => row.resourceId === mappedResource.id && row.field === field);
        query = { resourceId: mappedResource.id, field };
        origins = mappings.map(mapping => {
          const headers = nativeSides[side].parseResult.data.sourceElements;
          const header = headers.filter(header => mapping.sourcePath === header.sourcePath || mapping.sourcePath.startsWith(header.sourcePath + '/')).sort((a, b) => b.sourcePath.length - a.sourcePath.length)[0];
          const member = mapping.sourcePath.slice(header.sourcePath.length);
          return { filePath: origin.filePath, sourcePath: origin.sourcePath + header.sourcePath.slice(resource.sourcePath.length), logicalPath: mapping.sourcePath,
            ...(member ? { memberPath: member } : {}), resourceId: mappedResource.id, derived: false, field };
        });
      }
      exactOrigins(previews[side], query, origins, project);
      const original = previews[side].parseResult.data.resources.find(row => row.id === resource.id);
      if (!previews[side].ownersOf(focus.sidecar ?? focus.xml).includes(original)) throw new Error(`${project}: /fixture/ownersOf lost original routine`);
    }
  }
  return { ...report, previous: proofs[0].report, current: proofs[1].report, byteChanges: bytes };
}

export function verifyPinnedCheckout(directory, expected, label) {
  let actual;
  try { actual = execFileSync('git', ['-C', directory, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
  catch { throw new Error(`${label}: missing Git checkout at ${directory}`); }
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, found ${actual}`);
  return actual;
}
function role(path) {
  if (path === 'manifest.json') return { role: 'manifest' };
  if (path === '.gitattributes') return { role: 'attributes' };
  if (path === 'RSLogix5000Content/export-options.yaml') return { role: 'options' };
  if (path === 'RSLogix5000Content/RSLogix5000Content.xml') return { role: 'skeleton' };
  const flat = /^RSLogix5000Content\/(DataTypes|Modules|AlarmDefinitions|Tags|Tasks|Trends|DataLogs)\/[^/]+\.xml$/i.exec(path);
  if (flat) return { role: 'collection', collection: flat[1] };
  const owner = /^RSLogix5000Content\/(Programs|AddOnInstructionDefinitions)\/([^/]+)\/([^/]+)(?:\/([^/]+))?$/i.exec(path);
  if (!owner) throw new Error(`unaccounted physical path ${path}`);
  const identity = { kind: owner[1] === 'Programs' ? 'program' : 'aoi', directory: `RSLogix5000Content/${owner[1]}/${owner[2]}` };
  if (!owner[4] && /\.xml$/i.test(owner[3])) return { role: 'descriptor', collection: owner[1], owner: identity };
  if (owner[3] === 'Tags' && identity.kind === 'program' && /\.xml$/i.test(owner[4] ?? '')) return { role: 'collection', collection: 'Tags', owner: identity };
  if (owner[3] === 'Routines' && /\.(xml|st)$/i.test(owner[4] ?? '')) return { role: /\.xml$/i.test(owner[4]) ? 'routine' : 'structured-text', collection: 'Routines', owner: identity };
  throw new Error(`unaccounted physical path ${path}`);
}
export function accountPreviewFiles(project, files, layout) {
  const manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(files['manifest.json']));
  const declared = new Map(manifest.files.map(row => [row.path, row]));
  if (declared.size !== manifest.files.length) throw new Error(`${project}: duplicate inventory path`);
  const observed = new Map(layout.entries.map(row => [row.path, row]));
  if (observed.size !== layout.entries.length) throw new Error(`${project}: duplicate classified path`);
  const roles = {};
  for (const [path, bytes] of Object.entries(files)) {
    let expected;
    try { expected = role(path); } catch (error) { throw new Error(`${project}: ${error.message}`); }
    const actual = observed.get(path);
    if (!actual || differences({ ...actual, path: undefined }, { ...expected, path: undefined }).length) throw new Error(`${project}: ${path}: incorrect or missing physical role`);
    roles[`${expected.owner?.kind ?? 'controller'}:${expected.role}:${expected.collection ?? ''}`] = (roles[`${expected.owner?.kind ?? 'controller'}:${expected.role}:${expected.collection ?? ''}`] ?? 0) + 1;
    if (path === 'manifest.json') continue;
    const entry = declared.get(path);
    if (!entry || entry.sizeBytes !== bytes.byteLength || entry.sha256 !== hash(bytes)) throw new Error(`${project}: ${path}: inventory bytes differ`);
    declared.delete(path); observed.delete(path);
  }
  observed.delete('manifest.json');
  if (declared.size || observed.size) throw new Error(`${project}: unaccounted entries ${[...declared.keys(), ...observed.keys()].join(', ')}`);
  return { observedFiles: Object.keys(files).length, inventoryEntries: manifest.files.length, inventoriedBytes: manifest.files.reduce((sum, row) => sum + row.sizeBytes, 0), roles };
}
export function verifyNativeResults(jobs, results, readOutput) {
  const byProject = new Map(results.map(row => [row.project, row]));
  if (results.length !== jobs.length || byProject.size !== jobs.length || results.some(row => row.error)
    || jobs.some(job => !byProject.has(job.project))) throw new Error('Native oracle project correspondence failed');
  for (const job of jobs) {
    if (byProject.get(job.project).sha256 !== hash(readOutput(job.output))) throw new Error(`Native oracle hash differs for ${job.project}`);
  }
}
export function assertPinnedInventory(project, files, baseline) {
  const manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(files['manifest.json']));
  if (hash(files['manifest.json']) !== baseline.manifestSha256 || manifest.files.length !== baseline.entries
    || manifest.files.reduce((sum, row) => sum + row.sizeBytes, 0) !== baseline.bytes) {
    throw new Error(`${project}: manifest differs from the frozen pinned inventory`);
  }
}
export function walkPreviewFiles(directory, parent = '') {
  const files = Object.create(null);
  for (const row of readdirSync(join(directory, parent), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const path = parent ? `${parent}/${row.name}` : row.name;
    if (row.isSymbolicLink()) throw new Error(`Symbolic links are not corpus files: ${directory}/${path}`);
    if (row.isDirectory()) Object.assign(files, walkPreviewFiles(directory, path));
    else if (row.isFile()) files[path] = readFileSync(join(directory, path));
    else throw new Error(`Unsupported corpus filesystem entry: ${directory}/${path}`);
  }
  return files;
}
export const fingerprintPreviewFiles = files => Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b, 'en')).map(([path, bytes]) => [path, { bytes: bytes.byteLength, sha256: hash(bytes) }]));
export const previewSource = files => ({ entries: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })), readBytes: async path => files[path] });
function realFuturePath(path) {
  let existing = resolve(path);
  const suffix = [];
  while (!existsSync(existing)) { suffix.unshift(basename(existing)); existing = dirname(existing); }
  return resolve(realpathSync(existing), ...suffix);
}
export function assertEvidenceOutput(output, input) {
  const canonical = realFuturePath(output), path = relative(realpathSync(input), canonical);
  if (!path || path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path)) throw new Error(`Output must be outside the pinned input: ${output}`);
  return canonical;
}

/** Explicit invocation never turns a missing/wrong corpus or native producer into a skip. */
export async function runCorpus({ samplesRoot, producerRoot, vendorAssemblyDir, output, api }) {
  if (![samplesRoot, producerRoot, vendorAssemblyDir, output].every(Boolean)) throw new Error('Explicit corpus mode requires --samples-root, --producer-root, --vendor-assembly-dir and --output.');
  verifyPinnedCheckout(samplesRoot, PINS.samples, 'samples'); verifyPinnedCheckout(producerRoot, PINS.producer, 'producer');
  api ??= await import(new URL('../dist/index.js', import.meta.url));
  const dll = join(vendorAssemblyDir, 'L5xploderLib.dll');
  if (!existsSync(dll) || hash(readFileSync(dll)) !== PINS.producerDll) throw new Error('producer: missing or wrong pinned L5xploderLib.dll');
  output = assertEvidenceOutput(output, samplesRoot); assertEvidenceOutput(output, producerRoot);
  mkdirSync(output, { recursive: true });
  if (readdirSync(output).length) throw new Error(`Evidence output must be empty: ${output}`);
  const baseline = json(new URL('../tests/fixtures/exploded-preview/corpus-baseline.json', import.meta.url));
  const root = join(samplesRoot, 'ACD files/v34');
  const names = readdirSync(root, { withFileTypes: true }).filter(row => row.isDirectory() && row.name.endsWith('.preview')).map(row => row.name).sort();
  if (names.length !== 64 || differences(names, baseline.projects.map(row => row.project).sort()).length) throw new Error('samples: expected the exact 64 pinned preview projects');
  const before = {}, jobs = [];
  for (const name of names) {
    const files = walkPreviewFiles(join(root, name));
    assertPinnedInventory(name, files, baseline.projects.find(row => row.project === name));
    before[name] = fingerprintPreviewFiles(files);
    jobs.push({ project: name, input: join(root, name), output: join(resolve(output), name.replace(/\.preview$/, '.L5X')) });
  }
  writeCorpusJson(join(output, 'original-inventory.json'), before); writeCorpusJson(join(output, 'native-jobs.json'), jobs);
  const report = { passed: false, pins: PINS, libraryCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dirname(fileURLToPath(import.meta.url)), encoding: 'utf8' }).trim(),
    runtime: { node: process.version, icu: process.versions.icu, dotnet: execFileSync('dotnet', ['--info'], { encoding: 'utf8' }), platform: process.platform, architecture: process.arch }, projects: [], originalsUnchanged: false };
  report.bundleSha256 = hash(readFileSync(new URL('../dist/index.js', import.meta.url)));
  report.harnessSha256 = hash(readFileSync(fileURLToPath(import.meta.url)));
  report.sourceFingerprint = hash(JSON.stringify(fingerprintPreviewFiles(walkPreviewFiles(fileURLToPath(new URL('../src/', import.meta.url))))));
  report.baselineSha256 = hash(readFileSync(new URL('../tests/fixtures/exploded-preview/corpus-baseline.json', import.meta.url)));
  let executionError;
  try {
    const project = fileURLToPath(new URL('exploded-preview-oracle/Generate.csproj', import.meta.url));
    const command = ['run', '--project', project, `-p:VendorAssemblyDir=${resolve(vendorAssemblyDir)}`, `-p:BaseIntermediateOutputPath=${resolve(output)}/native-build/obj/`, `-p:BaseOutputPath=${resolve(output)}/native-build/bin/`, '--', join(resolve(output), 'native-jobs.json'), join(resolve(output), 'native-results.json')];
    report.nativeCommand = ['dotnet', ...command];
    writeFileSync(join(output, 'native.log'), execFileSync('dotnet', command, { encoding: 'utf8', timeout: 120_000, maxBuffer: 4 * 1024 * 1024 }));
    const native = json(join(output, 'native-results.json'));
    if (native.loadedAssembly.sha256 !== PINS.producerDll) throw new Error('Native loaded producer assembly differs from the pin');
    report.loadedAssembly = native.loadedAssembly;
    verifyNativeResults(jobs, native.results, path => readFileSync(path));
    for (const job of jobs) {
      const row = { project: job.project, passed: false, manifestSha256: before[job.project]['manifest.json'].sha256, oracleSha256: hash(readFileSync(job.output)) };
      try {
        const files = walkPreviewFiles(job.input), revision = await api.openExplodedPreview(previewSource(files));
        Object.assign(row, accountPreviewFiles(job.project, files, revision.layout));
        const oracleText = readFileSync(job.output, 'utf8'), oracle = api.parseDocumentString(oracleText, 'l5x');
        const comparison = assertPreviewParity({ project: job.project, revision, oracle, oracleText, files });
        Object.assign(row, comparison, { status: oracle.status, warnings: oracle.warnings, counts: {} });
        for (const resource of oracle.data.resources) row.counts[resource.kind] = (row.counts[resource.kind] ?? 0) + 1;
        const prior = baseline.projects.find(entry => entry.project === job.project);
        if (differences(row.counts, prior.resourceCounts).length || oracle.status !== prior.status) throw new Error(`${job.project}: per-project historical baseline drift`);
        if (job.project === 'Cam_Recovery_MCSV.preview' || job.project === 'SOE_Module_FIFOExtract.preview') {
          const isFile = job.project.startsWith('Cam_');
          if (isFile ? row.inventoryEntries !== 261 : row.inventoriedBytes !== 2500219) throw new Error(`${job.project}: pinned extreme changed`);
          const limited = await api.openExplodedPreview(previewSource(files), { resourceLimits: isFile ? { maxFiles: 260 } : { maxSourceBytes: 2500218 } });
          const code = isFile ? 'PREVIEW_FILE_LIMIT_EXCEEDED' : 'SOURCE_BYTE_LIMIT_EXCEEDED';
          if (limited.parseResult.success || limited.parseResult.data !== undefined || !limited.diagnostics.some(issue => issue.code === code)) throw new Error(`${job.project}: tight operation-wide cap did not abort`);
          const capturedPaths = Object.keys(files).filter(path => limited.readRaw(path) !== undefined);
          if (capturedPaths.some(path => hash(limited.readRaw(path)) !== hash(files[path]))) throw new Error(`${job.project}: captured original changed after abort`);
          row.tightLimit = { code, success: limited.parseResult.success, capturedPaths };
        }
        row.passed = true;
      } catch (error) { row.error = error.message; if (error.differences) row.differences = error.differences; }
      report.projects.push(row); writeCorpusJson(join(output, 'report.json'), report);
      console.log(`${row.passed ? 'PASS' : 'FAIL'} ${job.project}${row.error ? ': ' + row.error : ''}`);
    }
    report.inventoryEntries = report.projects.reduce((sum, row) => sum + (row.inventoryEntries ?? 0), 0);
    report.observedFiles = report.projects.reduce((sum, row) => sum + (row.observedFiles ?? 0), 0);
    report.inventoriedBytes = report.projects.reduce((sum, row) => sum + (row.inventoriedBytes ?? 0), 0);
    report.roles = {};
    for (const row of report.projects) for (const [role, count] of Object.entries(row.roles ?? {})) report.roles[role] = (report.roles[role] ?? 0) + count;
    report.passed = report.projects.every(row => row.passed) && report.inventoryEntries === 4429;
  } catch (error) { executionError = error; report.error = error.message; }
  finally {
    const after = Object.fromEntries(names.map(name => [name, fingerprintPreviewFiles(walkPreviewFiles(join(root, name)))]));
    writeCorpusJson(join(output, 'final-inventory.json'), after);
    report.originalsUnchanged = differences(after, before).length === 0;
    report.passed &&= report.originalsUnchanged;
    writeCorpusJson(join(output, 'report.json'), report);
  }
  if (!report.passed) throw executionError ?? new Error(`Corpus gate failed; see ${join(output, 'report.json')}`);
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2), options = {};
    const names = { '--samples-root': 'samplesRoot', '--producer-root': 'producerRoot', '--vendor-assembly-dir': 'vendorAssemblyDir', '--output': 'output' };
    for (let index = 0; index < args.length; index += 2) {
      if (!names[args[index]] || !args[index + 1]) throw new Error('Expected named corpus paths: --samples-root --producer-root --vendor-assembly-dir --output');
      options[names[args[index]]] = args[index + 1];
    }
    await runCorpus(options);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
