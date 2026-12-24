import { indexExplodedPreview, parseDocumentString } from '../src';
import type {
  ExplodedPreviewIndex, GitPreviewFileChange, InstructionContext, PlcDocument, VerifiedExplodedPreviewSource,
} from '../src';

export interface FileProject {
  kind: 'file';
  name: string;
  text: string;
  document: PlcDocument;
  instructionContext?: InstructionContext;
}
export interface FolderProject {
  kind: 'folder';
  name: string;
  files: ReadonlyMap<string, Uint8Array>;
  source: VerifiedExplodedPreviewSource;
  index: ExplodedPreviewIndex;
}
export type Project = FileProject | FolderProject;

export function openText(name: string, text: string): FileProject {
  const result = parseDocumentString(text);
  if (!result.data) {
    throw new Error(result.errors?.map(issue => issue.message).join('\n') || `${name} could not be opened.`);
  }
  return { kind: 'file', name, text, document: result.data, instructionContext: result.context };
}

/** Read a browser folder selection once. Browsing and comparison then use the same bytes. */
export async function openFolder(files: readonly File[]): Promise<FolderProject> {
  const name = files[0]?.webkitRelativePath.split('/')[0];
  if (!name) throw new Error('Choose a preview folder.');
  const captured = new Map(await Promise.all(files.map(async file => [
    file.webkitRelativePath.slice(name.length + 1), new Uint8Array(await file.arrayBuffer()),
  ] as const)));
  const source: VerifiedExplodedPreviewSource = {
    entries: [...captured].map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })),
    readBytes: async (path, { offset, length }) => {
      const bytes = captured.get(path);
      if (!bytes) throw new Error(`The preview has no file at ${path}.`);
      return bytes.slice(offset, offset + length);
    },
  };
  const index = await indexExplodedPreview(source);
  if (!index.available) {
    throw new Error(index.diagnostics.map(issue => `${issue.path}: ${issue.message}`).join('\n') || `${name} is not a preview folder.`);
  }
  return { kind: 'folder', name, files: captured, source, index };
}

/** An application would pass the file changes that Git reports. The demo compares the bytes instead. */
export function changedFiles(previous: FolderProject, current: FolderProject): GitPreviewFileChange[] {
  const paths = new Set([...previous.files.keys(), ...current.files.keys()]);
  return [...paths].flatMap((path): GitPreviewFileChange[] => {
    const before = previous.files.get(path), after = current.files.get(path);
    if (!before) return [{ path, status: 'added' }];
    if (!after) return [{ path, status: 'removed' }];
    const same = before.byteLength === after.byteLength && before.every((byte, position) => byte === after[position]);
    return same ? [] : [{ path, status: 'modified' }];
  });
}
