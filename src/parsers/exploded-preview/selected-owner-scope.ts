import type { ExplodedPreviewDeclaration, ExplodedPreviewIndex, ExplodedPreviewOwner } from './index-exploded-preview';
import { classifyPath } from './v2/layout';

/** Missing metadata cannot establish a missing declaration or a complete interface. */
export function hasUnavailableOwnerDeclarations(index: ExplodedPreviewIndex, owner: ExplodedPreviewOwner): boolean {
  const ownerDirectory = classifyPath(owner.sourcePath).entry.owner?.directory;
  return index.diagnostics.some(issue => {
    if (!['INVALID_PREVIEW_METADATA', 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY', 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY', 'UNAVAILABLE_PREVIEW_DECLARATION_SCOPE'].includes(issue.code)) return false;
    if (issue.path === owner.sourcePath) return true;
    const route = classifyPath(issue.path).entry;
    return ownerDirectory !== undefined && route.collection === 'Tags' && route.owner?.directory === ownerDirectory;
  });
}

/** A surviving subset of parameter headers cannot establish an AOI interface. */
export function completeAOIParameters(index: ExplodedPreviewIndex, owner: ExplodedPreviewOwner): readonly ExplodedPreviewDeclaration[] | undefined {
  if (owner.kind !== 'aoi' || owner.nameAvailable === false || hasUnavailableOwnerDeclarations(index, owner)) return undefined;
  const parameters = index.declarations.filter(item => item.ownerPath === owner.sourcePath && item.kind === 'parameter');
  const names = new Set(parameters.map(parameter => parameter.name.toUpperCase()));
  if (names.size !== parameters.length || parameters.some(parameter => parameter.scope !== 'aoi'
    || parameter.sourcePath !== owner.sourcePath || parameter.attributes.Name !== parameter.name || !parameter.dataType
    || !['Input', 'Output', 'InOut'].includes(parameter.attributes.Usage))) return undefined;
  return parameters;
}
