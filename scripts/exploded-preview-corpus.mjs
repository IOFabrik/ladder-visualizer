import { SaxesParser } from 'saxes';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PINS = Object.freeze({ samples: 'a91dbe8f69107fe4e4e2cff5febca812312a33c1', producer: '923a9675a53637515c8a5088ff7eed41a9b3eb82',
  producerDll: 'c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c' });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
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
  if (Object.is(actual, expected)) return found;
  const kind = value => value === null ? 'null' : typeof value !== 'object' ? typeof value
    : Array.isArray(value) ? 'array' : Object.prototype.toString.call(value);
  const actualKind = kind(actual), expectedKind = kind(expected);
  if (actualKind !== expectedKind || actual === null || expected === null || typeof actual !== 'object') {
    found.push({ path: path || '/', actual, expected }); return found;
  }
  if (Array.isArray(actual) && actual.length !== expected.length) found.push({ path: path || '/', actualLength: actual.length, expectedLength: expected.length });
  if (actual instanceof Map) differences([...actual], [...expected], `${path}/$map`, found, replacements);
  if (actual instanceof Set) differences([...actual], [...expected], `${path}/$set`, found, replacements);
  if (actual instanceof Date && !Object.is(actual.getTime(), expected.getTime())) found.push({ path: path || '/', actual, expected });
  for (const key of new Set([...ownKeys(actual), ...ownKeys(expected)])) {
    const next = `${path}/${pointer(key)}`;
    if (!Object.hasOwn(actual, key) || !Object.hasOwn(expected, key)) found.push({ path: next, actual: actual[key], expected: expected[key], missing: !Object.hasOwn(actual, key) ? 'actual' : 'expected' });
    else differences(actual[key], expected[key], next, found, replacements);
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
export function assertPreviewParity({ project, revision, oracle, oracleText, files }) {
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
  return { ...assertDocumentParity(revision.parseResult, oracle, project, replacements), exceptions };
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
function walk(directory, parent = '') {
  const files = Object.create(null);
  for (const row of readdirSync(join(directory, parent), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const path = parent ? `${parent}/${row.name}` : row.name;
    if (row.isSymbolicLink()) throw new Error(`Symbolic links are not corpus files: ${directory}/${path}`);
    if (row.isDirectory()) Object.assign(files, walk(directory, path));
    else if (row.isFile()) files[path] = readFileSync(join(directory, path));
    else throw new Error(`Unsupported corpus filesystem entry: ${directory}/${path}`);
  }
  return files;
}
const fingerprints = files => Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b, 'en')).map(([path, bytes]) => [path, { bytes: bytes.byteLength, sha256: hash(bytes) }]));
const source = files => ({ entries: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })), readBytes: async path => files[path] });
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
    const files = walk(join(root, name));
    assertPinnedInventory(name, files, baseline.projects.find(row => row.project === name));
    before[name] = fingerprints(files);
    jobs.push({ project: name, input: join(root, name), output: join(resolve(output), name.replace(/\.preview$/, '.L5X')) });
  }
  writeJson(join(output, 'original-inventory.json'), before); writeJson(join(output, 'native-jobs.json'), jobs);
  const report = { passed: false, pins: PINS, libraryCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dirname(fileURLToPath(import.meta.url)), encoding: 'utf8' }).trim(),
    runtime: { node: process.version, icu: process.versions.icu, dotnet: execFileSync('dotnet', ['--info'], { encoding: 'utf8' }), platform: process.platform, architecture: process.arch }, projects: [], originalsUnchanged: false };
  report.bundleSha256 = hash(readFileSync(new URL('../dist/index.js', import.meta.url)));
  report.harnessSha256 = hash(readFileSync(fileURLToPath(import.meta.url)));
  report.sourceFingerprint = hash(JSON.stringify(fingerprints(walk(fileURLToPath(new URL('../src/', import.meta.url))))));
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
        const files = walk(job.input), revision = await api.openExplodedPreview(source(files));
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
          const limited = await api.openExplodedPreview(source(files), { resourceLimits: isFile ? { maxFiles: 260 } : { maxSourceBytes: 2500218 } });
          const code = isFile ? 'PREVIEW_FILE_LIMIT_EXCEEDED' : 'SOURCE_BYTE_LIMIT_EXCEEDED';
          if (limited.parseResult.success || limited.parseResult.data !== undefined || !limited.diagnostics.some(issue => issue.code === code)) throw new Error(`${job.project}: tight operation-wide cap did not abort`);
          const capturedPaths = Object.keys(files).filter(path => limited.readRaw(path) !== undefined);
          if (capturedPaths.some(path => hash(limited.readRaw(path)) !== hash(files[path]))) throw new Error(`${job.project}: captured original changed after abort`);
          row.tightLimit = { code, success: limited.parseResult.success, capturedPaths };
        }
        row.passed = true;
      } catch (error) { row.error = error.message; if (error.differences) row.differences = error.differences; }
      report.projects.push(row); writeJson(join(output, 'report.json'), report);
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
    const after = Object.fromEntries(names.map(name => [name, fingerprints(walk(join(root, name)))]));
    writeJson(join(output, 'final-inventory.json'), after);
    report.originalsUnchanged = differences(after, before).length === 0;
    report.passed &&= report.originalsUnchanged;
    writeJson(join(output, 'report.json'), report);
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
