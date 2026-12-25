import { expect } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewRoutine } from '../src';
import { routineBodies } from '../src/routine-bodies';
import type { NormalizedRoutine, VerifiedExplodedPreviewSource } from '../src';
import type { LoadExplodedPreviewRoutineOptions } from '../src/parsers/exploded-preview/load-exploded-preview-routine';

export const previewRoot = 'RSLogix5000Content';
export const previewOptionsPath = `${previewRoot}/export-options.yaml`;
export const previewOptions = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';

/** The files that every preview needs, with one program named P. */
export const previewFiles = (files: Record<string, string | Uint8Array> = {}): Record<string, string | Uint8Array> => ({
  [previewOptionsPath]: previewOptions,
  [`${previewRoot}/${previewRoot}.xml`]: '<RSLogix5000Content SoftwareRevision="34.01"><Controller Name="C"/></RSLogix5000Content>',
  [`${previewRoot}/Programs/P/P.xml`]: '<Program Name="P"/>',
  ...files,
});

export function previewSource(files: Record<string, string | Uint8Array>): VerifiedExplodedPreviewSource {
  const bytes = new Map(Object.entries(files).map(([path, value]) => [path, typeof value === 'string' ? new TextEncoder().encode(value) : value]));
  return {
    entries: [...bytes].map(([path, value]) => ({ path, sizeBytes: value.byteLength })),
    readBytes: async (path, { offset, length }) => bytes.get(path)!.slice(offset, offset + length),
  };
}

export async function loadRoutine(files: Record<string, string | Uint8Array>, path: string, options?: LoadExplodedPreviewRoutineOptions) {
  const source = previewSource(files), index = await indexExplodedPreview(source);
  expect(index.available, JSON.stringify(index.diagnostics)).toBe(true);
  return { index, ...await loadExplodedPreviewRoutine(source, index, path, options) };
}

/** What a routine says, without the instruction details that depend on the rest of the project. */
export const routineText = (routine: NormalizedRoutine) => ({
  name: routine.name, type: routine.type, description: routine.description,
  bodies: routineBodies(routine).map(({ onlineEditType, stContent, rungs }) => ({ onlineEditType, stContent,
    rungs: rungs.map(({ number, raw, comment }) => ({ number, raw, comment })) })),
});
