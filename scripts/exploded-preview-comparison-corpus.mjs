import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PINS, accountPreviewFiles, assertEvidenceOutput, assertPinnedInventory, assertPreviewComparisonParity,
  copyPreviewRevision, editControllerDescription, expectedByteChanges, fingerprintPreviewFiles,
  previewSource, verifyNativeResults, verifyPinnedCheckout, walkPreviewFiles, writeCorpusJson,
} from './exploded-preview-corpus.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const description = 'Comparison corpus authored controller description revision.';
const skeletonPath = 'RSLogix5000Content/RSLogix5000Content.xml';
const namesIn = directory => readdirSync(directory, { withFileTypes: true })
  .filter(row => row.isDirectory() && row.name.endsWith('.preview')).map(row => row.name).sort();
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const contract = comparison => Object.fromEntries(['typed', 'coverage', 'affectedRoutines', 'projectFiles', 'metadataFiles', 'unavailable', 'diagnostics', 'source']
  .map(key => [key, comparison[key]]));

function scenarioInvariant(project, scenario, comparison) {
  if (!comparison.typed || comparison.coverage.typed !== 'available' || comparison.typed.summary.totalChanges !== 0
    || comparison.affectedRoutines.length !== 0 || comparison.unavailable.length !== 0 || comparison.diagnostics.length !== 0) {
    throw new Error(`${project}/${scenario}: expected a supported comparison with zero legacy changes and affected routines`);
  }
  const changes = comparison.typed.controllerInfo.changes;
  if (scenario === 'description') {
    if (changes.length !== 1 || changes[0].property !== 'description' || changes[0].newValue !== description
      || !same(comparison.projectFiles.map(row => [row.path, row.kind]), [[skeletonPath, 'modified']])
      || !same(comparison.metadataFiles.map(row => [row.path, row.kind]), [['manifest.json', 'modified']])
      || comparison.source.status !== 'different' || comparison.source.fidelity !== 'bytes') {
      throw new Error(`${project}/${scenario}: expected only the deterministic controller description and skeleton/manifest byte changes`);
    }
  } else if (changes.length || comparison.projectFiles.length || comparison.metadataFiles.length
    || comparison.source.status !== 'identical' || comparison.source.fidelity !== 'bytes') {
    throw new Error(`${project}/${scenario}: self/shuffled comparison must have no typed, original-file or metadata changes`);
  }
}
function independentCopies(project, previous, current) {
  const old = new Map(previous.map(row => [row.path, row]));
  if (old.size !== current.length) throw new Error(`${project}: revision copy inventories differ`);
  for (const row of current) {
    const other = old.get(row.path);
    if (!other || row.copy.device === other.copy.device && row.copy.inode === other.copy.inode) {
      throw new Error(`${project}: previous/current copies alias ${row.path}`);
    }
  }
}

/** Explicit opt-in gate: immutable pinned originals, independent edited copies, actual native pair oracles. */
export async function runComparisonCorpus({ samplesRoot, producerRoot, vendorAssemblyDir, output, api }) {
  if (![samplesRoot, producerRoot, vendorAssemblyDir, output].every(Boolean)) {
    throw new Error('Explicit comparison corpus mode requires --samples-root, --producer-root, --vendor-assembly-dir and --output.');
  }
  verifyPinnedCheckout(samplesRoot, PINS.samples, 'samples'); verifyPinnedCheckout(producerRoot, PINS.producer, 'producer');
  const dll = join(vendorAssemblyDir, 'L5xploderLib.dll');
  if (!existsSync(dll) || hash(readFileSync(dll)) !== PINS.producerDll) throw new Error('producer: missing or wrong pinned L5xploderLib.dll');
  output = assertEvidenceOutput(output, samplesRoot); assertEvidenceOutput(output, producerRoot);
  mkdirSync(output, { recursive: true });
  if (readdirSync(output).length) throw new Error(`Evidence output must be empty: ${output}`);
  api ??= await import(new URL('../dist/index.js', import.meta.url));
  const baselineUrl = new URL('../tests/fixtures/exploded-preview/corpus-baseline.json', import.meta.url);
  const baseline = json(baselineUrl), root = join(samplesRoot, 'ACD files/v34'), names = namesIn(root);
  if (names.length !== 64 || !same(names, baseline.projects.map(row => row.project).sort())) throw new Error('samples: expected the exact 64 pinned preview projects');
  const before = {};
  for (const name of names) {
    const files = walkPreviewFiles(join(root, name));
    assertPinnedInventory(name, files, baseline.projects.find(row => row.project === name));
    before[name] = fingerprintPreviewFiles(files);
  }
  writeCorpusJson(join(output, 'original-inventory.json'), before);
  const report = {
    passed: false, pins: PINS,
    libraryCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dirname(fileURLToPath(import.meta.url)), encoding: 'utf8' }).trim(),
    bundleSha256: hash(readFileSync(new URL('../dist/index.js', import.meta.url))),
    parserHarnessSha256: hash(readFileSync(new URL('exploded-preview-corpus.mjs', import.meta.url))),
    comparisonHarnessSha256: hash(readFileSync(fileURLToPath(import.meta.url))),
    baselineSha256: hash(readFileSync(baselineUrl)),
    sourceFingerprint: hash(JSON.stringify(fingerprintPreviewFiles(walkPreviewFiles(fileURLToPath(new URL('../src/', import.meta.url)))))),
    runtime: { node: process.version, icu: process.versions.icu, dotnet: execFileSync('dotnet', ['--info'], { encoding: 'utf8' }), platform: process.platform, architecture: process.arch },
    projects: [], originalsUnchanged: false,
  };
  let executionError;
  try {
    const jobs = [], paths = new Map();
    mkdirSync(join(output, 'oracles'));
    mkdirSync(join(output, 'scenarios'));
    for (const name of names) {
      const original = join(root, name), directory = join(output, 'revisions', name);
      const previous = join(directory, 'previous'), current = join(directory, 'current');
      const copies = { previous: copyPreviewRevision(original, previous), current: copyPreviewRevision(original, current) };
      independentCopies(name, copies.previous, copies.current);
      writeCorpusJson(join(directory, 'copy-proofs.json'), copies);
      const previousFiles = walkPreviewFiles(previous), edited = editControllerDescription(previousFiles);
      const byteChanges = expectedByteChanges(previousFiles, edited);
      if (!same(byteChanges.projectFiles.map(row => [row.path, row.kind]), [[skeletonPath, 'modified']])
        || !same(byteChanges.metadataFiles.map(row => [row.path, row.kind]), [['manifest.json', 'modified']])) {
        throw new Error(`${name}: controlled edit must change only skeleton XML and manifest`);
      }
      for (const row of [...byteChanges.projectFiles, ...byteChanges.metadataFiles]) writeFileSync(join(current, row.path), edited[row.path]);
      if (!same(fingerprintPreviewFiles(walkPreviewFiles(current)), fingerprintPreviewFiles(edited))) throw new Error(`${name}: edited copied revision differs from expected bytes`);
      const sides = {};
      for (const [side, input] of [['previous', previous], ['current', current]]) {
        const target = join(output, 'oracles', name.replace(/\.preview$/, '') + `.${side}.L5X`);
        jobs.push({ project: `${name}:${side}`, input, output: target }); sides[side] = { input, output: target };
      }
      paths.set(name, sides);
    }
    writeCorpusJson(join(output, 'native-jobs.json'), jobs);
    if (jobs.length !== 128) throw new Error('Comparison corpus requires exactly 128 native sides');
    const project = fileURLToPath(new URL('exploded-preview-oracle/Generate.csproj', import.meta.url));
    const command = ['run', '--project', project, `-p:VendorAssemblyDir=${resolve(vendorAssemblyDir)}`, `-p:BaseIntermediateOutputPath=${resolve(output)}/native-build/obj/`, `-p:BaseOutputPath=${resolve(output)}/native-build/bin/`, '--', join(output, 'native-jobs.json'), join(output, 'native-results.json')];
    report.nativeCommand = ['dotnet', ...command];
    writeFileSync(join(output, 'native.log'), execFileSync('dotnet', command, { encoding: 'utf8', timeout: 180_000, maxBuffer: 4 * 1024 * 1024 }));
    const native = json(join(output, 'native-results.json'));
    if (native.loadedAssembly.sha256 !== PINS.producerDll) throw new Error('Native loaded producer assembly differs from the pin');
    report.loadedAssembly = native.loadedAssembly;
    verifyNativeResults(jobs, native.results, path => readFileSync(path));
    for (const name of names) {
      const row = { project: name, passed: false, scenarios: [] };
      try {
        const sides = paths.get(name), previousFiles = walkPreviewFiles(sides.previous.input), currentFiles = walkPreviewFiles(sides.current.input);
        assertPinnedInventory(name, previousFiles, baseline.projects.find(entry => entry.project === name));
        const previous = await api.openExplodedPreview(previewSource(previousFiles));
        row.previousInventory = accountPreviewFiles(`${name}/previous`, previousFiles, previous.layout);
        const oldSource = readFileSync(sides.previous.output, 'utf8'), newSource = readFileSync(sides.current.output, 'utf8');
        row.manifestSha256 = { previous: hash(previousFiles['manifest.json']), current: hash(currentFiles['manifest.json']) };
        row.oracleSha256 = { previous: hash(readFileSync(sides.previous.output)), current: hash(readFileSync(sides.current.output)) };
        for (const scenario of ['self', 'shuffled', 'description']) {
          const nextFiles = scenario === 'description' ? currentFiles : previousFiles;
          const supplied = previewSource(nextFiles);
          if (scenario === 'shuffled') supplied.entries.reverse();
          const next = scenario === 'self' ? previous : await api.openExplodedPreview(supplied);
          if (scenario === 'description') row.currentInventory = accountPreviewFiles(`${name}/current`, currentFiles, next.layout);
          // Keep only this pair's models live; proof replacements use these exact retained objects.
          const oracle = api.diffDocuments({ state: 'present', source: oldSource }, { state: 'present', source: scenario === 'description' ? newSource : oldSource });
          const comparison = api.compareExplodedPreviews(previous, next);
          const result = assertPreviewComparisonParity({ project: `${name}/${scenario}`, previous, current: next, previousFiles, currentFiles: nextFiles, oracle, comparison });
          scenarioInvariant(name, scenario, comparison);
          const evidenceFile = `${name}.${scenario}.json`;
          const evidence = { scenario, passed: true, ...result, source: comparison.source };
          writeCorpusJson(join(output, 'scenarios', evidenceFile), { ...evidence, result: contract(comparison) });
          row.scenarios.push({ ...evidence, evidenceFile });
        }
        row.passed = row.scenarios.length === 3;
      } catch (error) { row.error = error.message; if (error.differences) row.differences = error.differences; }
      report.projects.push(row); writeCorpusJson(join(output, 'report.json'), report);
      console.log(`${row.passed ? 'PASS' : 'FAIL'} ${name}${row.error ? ': ' + row.error : ''}`);
    }
    report.inventoryEntries = report.projects.reduce((sum, row) => sum + (row.previousInventory?.inventoryEntries ?? 0), 0);
    report.scenarios = report.projects.reduce((sum, row) => sum + row.scenarios.length, 0);
    report.passed = report.projects.length === 64 && report.projects.every(row => row.passed) && report.inventoryEntries === 4429 && report.scenarios === 192;
  } catch (error) { executionError = error; report.error = error.message; }
  finally {
    try {
      const after = Object.fromEntries(names.map(name => [name, fingerprintPreviewFiles(walkPreviewFiles(join(root, name)))]));
      writeCorpusJson(join(output, 'final-inventory.json'), after);
      report.originalsUnchanged = same(before, after) && same(names, namesIn(root));
    } catch (error) { report.originalsUnchanged = false; report.originalInventoryError = error.message; }
    report.passed &&= report.originalsUnchanged;
    writeCorpusJson(join(output, 'report.json'), report);
  }
  if (!report.passed) throw executionError ?? new Error(`Comparison corpus gate failed; see ${join(output, 'report.json')}`);
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2), options = {};
    const names = { '--samples-root': 'samplesRoot', '--producer-root': 'producerRoot', '--vendor-assembly-dir': 'vendorAssemblyDir', '--output': 'output' };
    for (let index = 0; index < args.length; index += 2) {
      if (!names[args[index]] || !args[index + 1]) throw new Error('Expected named comparison corpus paths: --samples-root --producer-root --vendor-assembly-dir --output');
      options[names[args[index]]] = args[index + 1];
    }
    await runComparisonCorpus(options);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
