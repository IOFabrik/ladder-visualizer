import type { PreviewSource } from '../src';

/** Capture one browser folder selection; the opener owns path validation and reads. */
export function previewFolderSource(files: readonly File[]): { name: string; source: PreviewSource } {
  if (!files.length) throw new Error('Choose a preview folder containing files.');
  let name = '';
  const selected = files.map((file, index) => {
    const relative = file.webkitRelativePath;
    const separator = typeof relative === 'string' ? relative.indexOf('/') : -1;
    if (separator <= 0 || separator === relative.length - 1) {
      throw new Error('The folder selection must provide a relative path for every file.');
    }
    const folder = relative.slice(0, separator);
    if (index && folder !== name) throw new Error('Choose files from one preview folder.');
    name = folder;
    return { path: relative.slice(separator + 1), file };
  });
  const byPath = new Map(selected.map(({ path, file }) => [path, file]));
  return {
    name,
    source: {
      entries: selected.map(({ path, file }) => ({ path, sizeBytes: file.size })),
      readBytes: async path => {
        const file = byPath.get(path);
        if (!file) throw new Error(`The selected preview has no file at ${path}.`);
        return new Uint8Array(await file.arrayBuffer());
      },
    },
  };
}
