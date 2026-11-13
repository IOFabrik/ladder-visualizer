import type { ExplodedPreviewIndex, ExplodedPreviewOwner } from './index-exploded-preview';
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
