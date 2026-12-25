import { nameKey } from '../../names';
import { getApplicableRLLDefinitions } from '../../rll';
import type { ExplodedPreviewDeclaration, ExplodedPreviewIndex, ExplodedPreviewOwner } from './index-exploded-preview';
import type { PreviewDiagnostic } from './inventory';
import { classifyPath } from './v2/layout';

/** Missing metadata cannot establish a missing declaration or a complete interface. */
export function hasUnavailableOwnerDeclarations(
  index: ExplodedPreviewIndex, owner: ExplodedPreviewOwner, kind?: 'parameter' | 'localTag',
): boolean {
  const ownerDirectory = classifyPath(owner.sourcePath).entry.owner?.directory;
  return index.diagnostics.some(issue => {
    if (!['INVALID_PREVIEW_METADATA', 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY', 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY', 'UNAVAILABLE_PREVIEW_DECLARATION_SCOPE'].includes(issue.code)) return false;
    if (issue.path === owner.sourcePath) return issue.code !== 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY'
      || kind === undefined || owner.unavailableDeclarationIdentities?.includes(kind) !== false;
    if (kind !== undefined) return false;
    const route = classifyPath(issue.path).entry;
    return ownerDirectory !== undefined && route.collection === 'Tags' && route.owner?.directory === ownerDirectory;
  });
}

/** Find the AOIs that `names` calls, given by `nameKey`. A physical fallback can locate a diagnostic, but it cannot establish a callable AOI. */
export function calledPreviewAOIs(
  index: ExplodedPreviewIndex, names: ReadonlySet<string>, diagnostics: PreviewDiagnostic[],
  language: 'RLL' | 'FBD',
): ExplodedPreviewOwner[] {
  const candidates = index.aois.filter(owner => names.has(nameKey(owner.name)));
  if (!candidates.length) return [];
  const declared = new Map<string, ExplodedPreviewOwner | undefined>();
  for (const owner of candidates) if (owner.nameAvailable !== false) {
    const name = nameKey(owner.name);
    declared.set(name, declared.has(name) ? undefined : owner);
  }
  const { softwareRevision, processorType } = index;
  const nativeNames = language === 'RLL'
    ? new Set(getApplicableRLLDefinitions({ softwareRevision, processorType }).map(definition => definition.mnemonic)) : undefined;
  for (const owner of candidates) if (!declared.get(nameKey(owner.name)) && !nativeNames?.has(nameKey(owner.name))) {
    diagnostics.push({ code: 'UNAVAILABLE_PREVIEW_AOI_CONTEXT', path: owner.sourcePath,
      message: `The called AOI ${owner.name} requires an unambiguous declared name. Inspect its original file.` });
  }
  return [...declared.values()].filter(owner => owner !== undefined);
}

/** A surviving subset of parameter headers cannot establish an AOI interface. */
export function completeAOIParameters(index: ExplodedPreviewIndex, owner: ExplodedPreviewOwner): readonly ExplodedPreviewDeclaration[] | undefined {
  if (owner.kind !== 'aoi' || owner.nameAvailable === false || hasUnavailableOwnerDeclarations(index, owner, 'parameter')) return undefined;
  const parameters = index.declarations.filter(item => item.ownerPath === owner.sourcePath && item.kind === 'parameter');
  const names = new Set(parameters.map(parameter => nameKey(parameter.name)));
  if (names.size !== parameters.length || parameters.some(parameter => parameter.scope !== 'aoi'
    || parameter.sourcePath !== owner.sourcePath || parameter.attributes.Name !== parameter.name || !parameter.dataType
    || !['Input', 'Output', 'InOut'].includes(parameter.attributes.Usage))) return undefined;
  return parameters;
}

/** Whether an element has the attributes that the index read from the same file. */
export const matchesHeader = (node: Readonly<Record<string, unknown>>, expected: Readonly<Record<string, string>>): boolean =>
  Object.entries(expected).every(([name, value]) => node[`@_${name}`] === value);
