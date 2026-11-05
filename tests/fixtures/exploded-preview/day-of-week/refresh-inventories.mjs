import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
async function inventory(root, directory = '') {
  const entries = await readdir(new URL(directory, root), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = directory + entry.name;
    if (entry.isDirectory()) files.push(...await inventory(root, path + '/'));
    else if (path !== 'manifest.json') {
      const bytes = await readFile(new URL(path, root));
      files.push({ path, sha256: digest(bytes), sizeBytes: bytes.byteLength });
    }
  }
  return files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}
for (const side of ['previous', 'current']) {
  const root = new URL(`./${side}.preview/`, import.meta.url);
  const manifest = {
    schemaVersion: 2,
    fixture: { testGenerated: true, sourceIdentity: 'Synthetic revision marker; no ACD exists.' },
    source: { path: 'synthetic/DayOfWeek.ACD', sha256: digest(`Authored ${side} revision`), sizeBytes: 0 },
    generator: {
      helperVersion: '0.3.0-test-fixture',
      vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82',
      formatVersion: 2,
      configurationSha256: digest(await readFile(new URL('RSLogix5000Content/export-options.yaml', root))),
    },
    files: await inventory(root),
  };
  await writeFile(new URL('manifest.json', root), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Refreshed ${fileURLToPath(root)}`);
}
