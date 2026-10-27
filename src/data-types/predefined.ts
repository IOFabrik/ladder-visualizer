import type { NormalizedDataType } from '../types/normalized';
import { atomicNames, atomicSources, definitions, type ReportSource } from './predefined-data';

const reference = 'https://github.com/IOFabrik/ladder-visualizer/issues/118';

function reportProvenance(sources: ReportSource[]): string[] {
  return sources.map(([file, pages, sha256]) => `${file} (${pages} pages; SHA-256 ${sha256})`);
}

/** Fresh definitions: callers and parsed controllers never share mutable members. */
export function createPredefinedDataTypes(): NormalizedDataType[] {
  return [
    ...definitions.map(({ name, category, sizeInBytes, sources, members }): NormalizedDataType => ({
      name,
      class: 'BuiltIn',
      category,
      family: category === 'String' ? 'StringFamily' : 'NoFamily',
      resolution: 'Predefined',
      sizeInBytes,
      provenance: [reference, ...reportProvenance(sources)],
      members: members.map(([name, dataType, dimensions, radix, externalAccess, page]) => ({
        name, dataType, dimensions: [...dimensions], dimension: dimensions[0] ?? 0,
        radix, externalAccess,
        provenance: sources.map(([file]) => `${file}#page=${page}`),
      })),
    })),
    ...[...atomicNames, 'MODULE'].map((name): NormalizedDataType => ({
      name, class: 'BuiltIn', category: 'Predefined', resolution: 'Atomic', members: [],
      provenance: [reference, ...(name === 'MODULE'
        ? ['User confirmed memberless on 2026-10-27']
        : reportProvenance(atomicSources))],
    })),
  ].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Add the common reference catalog without changing the source declarations.
 * Exported definitions/observed structures win as a whole, even when partial;
 * only unresolved references use the bundled schema. No cross-version merging.
 */
export function withPredefinedDataTypes(exported: readonly NormalizedDataType[]): NormalizedDataType[] {
  const catalog = new Map(createPredefinedDataTypes().map((type) => [type.name, type]));
  for (const type of exported) {
    const predefined = catalog.get(type.name);
    if (predefined && type.resolution === 'Unresolved') {
      catalog.set(type.name, {
        ...predefined,
        provenance: [...(predefined.provenance ?? []), ...(type.provenance ?? [])],
      });
    } else if (predefined && (type.resolution === 'Inferred' || type.resolution === 'Conflict')) {
      // Observation supplies members, not a Family/category declaration. Retain
      // String classification, but never borrow a size from a different layout.
      catalog.set(type.name, { ...type, category: predefined.category, family: predefined.family });
    } else {
      catalog.set(type.name, type.name === 'BIT' && type.resolution === 'Unresolved'
        // L5X packed-member storage primitive; not an extra Studio catalog entry.
        ? { ...type, resolution: 'Atomic' }
        : type);
    }
  }
  return [...catalog.values()];
}
