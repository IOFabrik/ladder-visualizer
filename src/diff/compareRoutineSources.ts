import type { NormalizedRoutine, PlcDocument, PlcResource, PlcSourceElement, PlcVendorFragment } from '../types';
import type { CorrespondenceIssue, RoutineDiff, RoutineEditComparison } from './types';
import { diffRoutines } from './diffControllers';
import { diffFBD } from './diffFBD';
import { groupBy } from './matching';
import { sourceNamespaces } from './nativeComparisonView';

export type RoutineResource = Extract<PlcResource, { kind: 'routine' }>;
export interface RoutineSourceComparison {
  diff?: RoutineDiff;
  available: boolean;
  reason?: string;
  /** Includes unchanged and unavailable physical bodies independently of typed changes. */
  editComparisons?: RoutineEditComparison[];
}
type Owner = { kind: 'program' | 'aoi'; name: string };
interface Body {
  sourcePath: string;
  onlineEditType?: string;
  routine?: NormalizedRoutine;
  fragment?: PlcVendorFragment['value'];
}
interface Partition {
  bodies: Body[];
  available: boolean;
  reason?: string;
}
const bodyNames = ['RLLContent', 'STContent', 'FBDContent'];
const labelKey = (body: Body) => body.onlineEditType === undefined ? '\u0000' : `\u0001${body.onlineEditType}`;
/** Follow only source elements consumed by the existing body comparators. */
function comparedBodyElement(header: PlcSourceElement, body: PlcSourceElement): boolean {
  if (header.sourcePath === body.sourcePath) return true;
  if (!header.sourcePath.startsWith(body.sourcePath + '/')) return false;
  const names = header.sourcePath.slice(body.sourcePath.length + 1).split('/').map(name => name.replace(/\[\d+\]$/, ''));
  const textValues = (values: string[], fbd = false) => values.every(name =>
    (fbd ? ['Value', 'LocalizedText'] : ['Value', 'LocalizedDescription', 'LocalizedRevisionNote']).includes(name));
  if (body.name === 'STContent') return names.length === 1 && names[0] === 'Line';
  if (body.name === 'RLLContent') return names[0] === 'Rung' && (names.length === 1
    || names[1] === 'Text' && names.length === 2 || names[1] === 'Comment' && textValues(names.slice(2)));
  if (names[0] !== 'Sheet') return false;
  if (names.length <= 2) return true;
  if (names[1] === 'Description') return textValues(names.slice(2));
  if (names[1] === 'Block') return names.length === 3 && names[2] === 'Array';
  if (names[1] === 'AddOnInstruction') return names.length === 3 && names[2] === 'InOutParameter';
  return names[1] === 'TextBox' && names[2] === 'Text' && textValues(names.slice(3), true);
}

/** Group a document once, so that each routine reads only its own rows. */
export function indexRoutineSources(document: PlcDocument) {
  const headers = document.sourceElements ?? [], namespaces = sourceNamespaces(document);
  return {
    recorded: document.sourceElements !== undefined,
    resourceForeign: namespaces.resourceForeign,
    foreignHeaders: headers.filter(header => namespaces.foreign(header.sourcePath)),
    headers: groupBy(headers, header => header.sourcePath),
    children: groupBy(headers, header => header.parentPath),
    resources: groupBy(document.resources, item => item.sourcePath),
    resourcesByData: groupBy<object, PlcResource>(document.resources, item => item.data),
    fragments: groupBy(document.fragments, item => item.path),
    lineMappings: groupBy(document.mappings.filter(item => /^stContent\.\d+\.text$/.test(item.field)), item => item.sourcePath),
  };
}
export type RoutineSources = ReturnType<typeof indexRoutineSources>;

/** Use recorded source ownership, never infer edit boundaries from flattened rung/line numbers. */
function partition(sources: RoutineSources | undefined, resource: RoutineResource | undefined): Partition {
  if (!resource) return { bodies: [], available: true };
  if (!sources?.recorded || sources.resources.get(resource.sourcePath)?.filter(item => item.kind === 'routine'
    && item.id === resource.id && item.data === resource.data).length !== 1
    || sources.headers.get(resource.sourcePath)?.filter(item => item.name === 'Routine').length !== 1) {
    return { bodies: [], available: false, reason: 'Routine source ownership is unavailable.' };
  }
  const routine = resource.data;
  const expected = routine.type === 'RLL' ? 'RLLContent' : routine.type === 'ST' ? 'STContent'
    : routine.type === 'FBD' ? 'FBDContent' : undefined;
  const children = (sources.children.get(resource.sourcePath) ?? []).filter(item => bodyNames.includes(item.name));
  const bodies: Body[] = children.map(item => ({ sourcePath: item.sourcePath,
    ...(Object.prototype.hasOwnProperty.call(item.attributes, 'OnlineEditType')
      ? { onlineEditType: item.attributes.OnlineEditType } : {}) }));
  const unavailable = (reason: string): Partition => ({ bodies, available: false, reason });
  if (!expected || children.length === 0 || children.some(item => item.name !== expected)
    || new Set(children.map(item => item.sourcePath)).size !== children.length) {
    return unavailable('The exported routine body is unavailable or unsupported.');
  }
  if (sources.resourceForeign(resource) || sources.foreignHeaders.some(header =>
    children.some(body => comparedBodyElement(header, body)))) {
    return unavailable('The routine body contains XML in a foreign namespace.');
  }
  if (routine.type === 'FBD') {
    if (children.length !== 1 || Object.prototype.hasOwnProperty.call(children[0].attributes, 'OnlineEditType') || !routine.fbd) {
      return unavailable('FBD edit bodies cannot be compared independently.');
    }
    const fragments = sources.fragments.get(children[0].sourcePath);
    if (fragments?.length !== 1) return unavailable('Direct FBD source is unavailable.');
    bodies[0].routine = routine;
    bodies[0].fragment = fragments[0].value;
    return { bodies, available: true };
  }

  const rows = (body: PlcSourceElement, name: string) =>
    (sources.children.get(body.sourcePath) ?? []).filter(item => item.name === name);
  if (routine.type === 'RLL') {
    const allRungs: NormalizedRoutine['rungs'] = [];
    for (const [index, body] of children.entries()) {
      const rungs: NormalizedRoutine['rungs'] = [];
      for (const rung of rows(body, 'Rung')) {
        const matches = (sources.resources.get(rung.sourcePath) ?? []).filter((item): item is Extract<PlcResource, { kind: 'rung' }> =>
          item.kind === 'rung' && item.ownerId === resource.id);
        if (matches.length !== 1) return unavailable('A ladder edit body has incomplete rung ownership.');
        rungs.push(matches[0].data);
      }
      allRungs.push(...rungs);
      bodies[index].routine = { ...routine, rungs };
    }
    if (allRungs.length !== routine.rungs.length || allRungs.some((rung, index) => rung !== routine.rungs[index])) {
      return unavailable('A ladder edit body has incomplete rung ownership.');
    }
  } else {
    const allIndices: number[] = [];
    for (const [index, body] of children.entries()) {
      const lines: NonNullable<NormalizedRoutine['stContent']> = [];
      for (const line of rows(body, 'Line')) {
        const mappings = ['/#cdata', '/#text'].flatMap(leaf => sources.lineMappings.get(line.sourcePath + leaf) ?? [])
          .filter(item => item.resourceId === resource.id);
        if (mappings.length !== 1) return unavailable('A Structured Text edit body has incomplete line mappings.');
        const lineIndex = Number(mappings[0].field.split('.')[1]), normalized = routine.stContent?.[lineIndex];
        if (!normalized || !Number.isSafeInteger(lineIndex)) return unavailable('A Structured Text edit body has incomplete line mappings.');
        allIndices.push(lineIndex);
        lines.push(normalized);
      }
      bodies[index].routine = { ...routine, stContent: lines };
    }
    if (allIndices.length !== routine.stContent?.length || allIndices.some((value, index) => value !== index)) {
      return unavailable('A Structured Text edit body has incomplete line mappings.');
    }
  }
  return { bodies, available: true };
}

function headerDiff(previous: RoutineResource | undefined, current: RoutineResource | undefined, owner: Owner) {
  const view = (resource: RoutineResource | undefined) => resource ? [{ ...resource.data, rungs: [],
    stContent: resource.data.type === 'ST' ? [] : undefined, fbd: undefined }] : [];
  const result = diffRoutines(view(previous), view(current), [], owner)[0];
  if (!result) return undefined;
  return { name: result.name, kind: result.kind, routineType: result.routineType,
    propertyChanges: result.propertyChanges, oldRoutine: previous?.data, newRoutine: current?.data };
}

function bodyComparison(previous: Body | undefined, current: Body | undefined, owner: Owner,
  includeDescription = false): { available: boolean; diff?: RoutineDiff } {
  const oldRoutine = previous?.routine, newRoutine = current?.routine;
  if ((previous && !oldRoutine) || (current && !newRoutine)) return { available: false };
  const view = (routine: NormalizedRoutine | undefined) => routine ? [includeDescription
    ? routine : { ...routine, description: undefined }] : [];
  const correspondence: CorrespondenceIssue[] = [];
  let diff: RoutineDiff | undefined = diffRoutines(view(oldRoutine), view(newRoutine), correspondence, owner)[0];
  if (correspondence.length) return { available: false };
  if (oldRoutine?.fbd || newRoutine?.fbd) {
    const fbd = diffFBD(oldRoutine?.fbd, newRoutine?.fbd, { previous: previous?.fragment, current: current?.fragment });
    if (!fbd.complete) return { available: false };
    if (diff) diff = { ...diff, fbdDiff: fbd.hasChanges ? fbd : undefined };
    else if (fbd.hasChanges) diff = { name: (newRoutine ?? oldRoutine)!.name,
      kind: oldRoutine ? newRoutine ? 'modified' : 'removed' : 'added',
      routineType: (newRoutine ?? oldRoutine)!.type, fbdDiff: fbd };
    if (diff?.kind === 'modified' && !diff.propertyChanges?.length && !diff.rungDiffs?.length
      && !diff.stDiff && !diff.fbdDiff?.hasChanges) diff = undefined;
  }
  return { available: true, diff: diff && { ...diff, oldRoutine, newRoutine } };
}

/** Compare a routine's physical source bodies using the shared RLL/ST/FBD engines. */
export function compareRoutineSources(previousSources: RoutineSources | undefined, currentSources: RoutineSources | undefined,
  previous: RoutineResource | undefined, current: RoutineResource | undefined, owner: Owner): RoutineSourceComparison {
  const old = partition(previousSources, previous), next = partition(currentSources, current);
  const oldKeys = groupBy(old.bodies, labelKey), newKeys = groupBy(next.bodies, labelKey);
  const duplicates = [...oldKeys, ...newKeys].some(([, values]) => values.length !== 1);
  let available = old.available && next.available && !duplicates;
  const pairs: Array<{ previous?: Body; current?: Body; ambiguous: boolean }> = [];
  const used = new Set<Body>();
  for (const body of old.bodies) {
    const ambiguous = (oldKeys.get(labelKey(body))?.length ?? 0) > 1 || (newKeys.get(labelKey(body))?.length ?? 0) > 1;
    const counterpart = ambiguous ? undefined : newKeys.get(labelKey(body))?.[0];
    if (counterpart) used.add(counterpart);
    pairs.push({ previous: body, current: counterpart, ambiguous });
  }
  for (const body of next.bodies) if (!used.has(body)) pairs.push({ current: body,
    ambiguous: (oldKeys.get(labelKey(body))?.length ?? 0) > 1 || (newKeys.get(labelKey(body))?.length ?? 0) > 1 });
  const editComparisons = pairs.map<RoutineEditComparison>(pair => {
    const compared = available && !pair.ambiguous ? bodyComparison(pair.previous, pair.current, owner) : { available: false };
    if (!compared.available) available = false;
    const body = pair.current ?? pair.previous!;
    return { ...(body.onlineEditType === undefined ? {} : { onlineEditType: body.onlineEditType }),
      ...(pair.previous ? { previousSourcePath: pair.previous.sourcePath, previous: pair.previous.routine } : {}),
      ...(pair.current ? { currentSourcePath: pair.current.sourcePath, current: pair.current.routine } : {}),
      state: compared.available ? compared.diff ? 'changed' : 'unchanged' : 'unavailable', diff: compared.diff };
  });
  const header = headerDiff(previous, current, owner);
  if (!available) return { available: false,
    reason: old.reason ?? next.reason ?? (duplicates ? 'Edit body labels do not establish unique counterparts.' : 'Routine body comparison is unavailable.'),
    diff: header && { ...header, bodyComparison: 'unavailable' },
    ...(editComparisons.length ? { editComparisons } : {}) };
  const variants = old.bodies.length > 1 || next.bodies.length > 1
    || [...old.bodies, ...next.bodies].some(body => body.onlineEditType !== undefined);
  if (!variants) {
    const compared = bodyComparison(old.bodies[0], next.bodies[0], owner, true);
    return { available: true, diff: compared.diff && { ...compared.diff, oldRoutine: previous?.data, newRoutine: current?.data },
      ...(editComparisons.length ? { editComparisons } : {}) };
  }
  const changed = editComparisons.some(edit => edit.state === 'changed');
  const diff: RoutineDiff | undefined = header || changed ? {
    ...(header ?? { name: (current ?? previous)!.data.name,
      kind: previous ? current ? 'modified' : 'removed' : 'added', routineType: (current ?? previous)!.data.type }),
    oldRoutine: previous?.data, newRoutine: current?.data, editComparisons,
  } : undefined;
  return { available: true, diff, editComparisons };
}
