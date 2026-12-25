import type { NormalizedRoutine, PlcResource, PlcSourceElement, PlcVendorFragment } from '../types';
import type { RoutineDiff, RoutineEditComparison } from './types';
import { groupBy, type DocumentIndex } from '../source-elements';
import { diffRoutineBody, diffRoutineHeader, withBody, withoutBody } from './diffRoutines';
import { diffFBD } from './diffFBD';

export type RoutineResource = Extract<PlcResource, { kind: 'routine' }>;
export interface RoutineSourceComparison {
  diff?: RoutineDiff;
  available: boolean;
  reason?: string;
  /** The revisions that are unavailable on their own. Without them, only the pair could not be matched. */
  failed?: Array<'previous' | 'current'>;
  unpairedFBD?: boolean;
  /** Every labelled or unavailable physical body, including unchanged bodies. */
  editComparisons?: RoutineEditComparison[];
}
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

/** Use recorded source ownership, never infer edit boundaries from flattened rung/line numbers. */
function partition(index: DocumentIndex | undefined, resource: RoutineResource | undefined): Partition {
  if (!resource) return { bodies: [], available: true };
  if (!index?.recorded || index.resourcesByPath().get(resource.sourcePath)?.filter(item => item.kind === 'routine'
    && item.id === resource.id && item.data === resource.data).length !== 1
    || index.element(resource.sourcePath)?.name !== 'Routine') {
    return { bodies: [], available: false, reason: 'Routine source ownership is unavailable.' };
  }
  const routine = resource.data;
  const expected = routine.type === 'RLL' ? 'RLLContent' : routine.type === 'ST' ? 'STContent'
    : routine.type === 'FBD' ? 'FBDContent' : undefined;
  const children = (index.childrenByPath().get(resource.sourcePath) ?? []).filter(item => bodyNames.includes(item.name));
  const bodies: Body[] = children.map(item => ({ sourcePath: item.sourcePath,
    ...(Object.prototype.hasOwnProperty.call(item.attributes, 'OnlineEditType')
      ? { onlineEditType: item.attributes.OnlineEditType } : {}) }));
  const unavailable = (reason: string): Partition => ({ bodies, available: false, reason });
  if (!expected || children.length === 0 || children.some(item => item.name !== expected)
    || new Set(children.map(item => item.sourcePath)).size !== children.length) {
    return unavailable('The exported routine body is unavailable or unsupported.');
  }
  if (index.resourceForeign(resource) || index.foreignElements().some(header =>
    children.some(body => comparedBodyElement(header, body)))) {
    return unavailable('The routine body contains XML in a foreign namespace.');
  }
  if (routine.type === 'FBD') {
    if (children.length !== 1 || Object.prototype.hasOwnProperty.call(children[0].attributes, 'OnlineEditType') || !routine.fbd) {
      return unavailable('FBD edit bodies cannot be compared independently.');
    }
    const fragments = index.fragmentsByPath().get(children[0].sourcePath);
    if (fragments?.length !== 1) return unavailable('Direct FBD source is unavailable.');
    bodies[0].routine = routine;
    bodies[0].fragment = fragments[0].value;
    return { bodies, available: true };
  }

  const rows = (body: PlcSourceElement, name: string) =>
    (index.childrenByPath().get(body.sourcePath) ?? []).filter(item => item.name === name);
  if (routine.type === 'RLL') {
    const allRungs: NormalizedRoutine['rungs'] = [];
    for (const [position, body] of children.entries()) {
      const rungs: NormalizedRoutine['rungs'] = [];
      for (const rung of rows(body, 'Rung')) {
        const matches = (index.resourcesByPath().get(rung.sourcePath) ?? []).filter((item): item is Extract<PlcResource, { kind: 'rung' }> =>
          item.kind === 'rung' && item.ownerId === resource.id);
        if (matches.length !== 1) return unavailable('A ladder edit body has incomplete rung ownership.');
        rungs.push(matches[0].data);
      }
      for (const rung of rungs) allRungs.push(rung);
      bodies[position].routine = { ...routine, rungs };
    }
    if (allRungs.length !== routine.rungs.length || allRungs.some((rung, position) => rung !== routine.rungs[position])) {
      return unavailable('A ladder edit body has incomplete rung ownership.');
    }
  } else {
    const allIndices: number[] = [];
    for (const [position, body] of children.entries()) {
      const lines: NonNullable<NormalizedRoutine['stContent']> = [];
      for (const line of rows(body, 'Line')) {
        const mappings = ['/#cdata', '/#text'].flatMap(leaf => index.lineMappingsByPath().get(line.sourcePath + leaf) ?? [])
          .filter(item => item.resourceId === resource.id);
        if (mappings.length !== 1) return unavailable('A Structured Text edit body has incomplete line mappings.');
        const lineIndex = Number(mappings[0].field.split('.')[1]), normalized = routine.stContent?.[lineIndex];
        if (!normalized || !Number.isSafeInteger(lineIndex)) return unavailable('A Structured Text edit body has incomplete line mappings.');
        allIndices.push(lineIndex);
        lines.push(normalized);
      }
      bodies[position].routine = { ...routine, stContent: lines };
    }
    if (allIndices.length !== routine.stContent?.length || allIndices.some((value, position) => value !== position)) {
      return unavailable('A Structured Text edit body has incomplete line mappings.');
    }
  }
  return { bodies, available: true };
}

const hasRepeatedLabel = (bodies: Body[]) => new Set(bodies.map(labelKey)).size !== bodies.length;
/** Whether one revision's bodies identify themselves, so that another revision could be compared with them. */
function identifiable({ available, bodies }: Partition): boolean {
  return available && !hasRepeatedLabel(bodies) && bodies.every(({ routine, fragment }) =>
    !routine?.fbd || diffFBD(routine.fbd, routine.fbd, { previous: fragment, current: fragment }).complete);
}

/** Compare a routine's physical source bodies. */
export function compareRoutineSources(previousIndex: DocumentIndex | undefined, currentIndex: DocumentIndex | undefined,
  previous: RoutineResource | undefined, current: RoutineResource | undefined): RoutineSourceComparison {
  if (!previous && !current) return { available: true };
  const old = partition(previousIndex, previous), next = partition(currentIndex, current);
  const header = diffRoutineHeader(previous?.data, current?.data);
  const oldBodies = groupBy(old.bodies, labelKey), newBodies = groupBy(next.bodies, labelKey);
  const repeated = hasRepeatedLabel(old.bodies) || hasRepeatedLabel(next.bodies);
  // A repeated label pairs nothing. Each of its bodies stays separate.
  const pairs: Array<{ previous?: Body; current?: Body }> = [...new Set([...oldBodies.keys(), ...newBodies.keys()])].flatMap(label => {
    const before = oldBodies.get(label) ?? [], after = newBodies.get(label) ?? [];
    return before.length > 1 || after.length > 1 ? [...before.map(body => ({ previous: body })), ...after.map(body => ({ current: body }))]
      : [{ previous: before[0], current: after[0] }];
  });
  const compared = old.available && next.available && !repeated ? pairs.map(pair => diffRoutineBody(
    pair.previous?.routine, pair.current?.routine, { previous: pair.previous?.fragment, current: pair.current?.fragment })) : undefined;
  const available = compared?.every(body => body.complete) ?? false;
  const editComparisons = pairs.map<RoutineEditComparison>((pair, position) => {
    const body = pair.current ?? pair.previous!;
    // The routine's own header already reports a changed description.
    const diff = available ? withBody(diffRoutineHeader(pair.previous?.routine, pair.current?.routine, ['type']), compared![position]) : undefined;
    return { ...(body.onlineEditType === undefined ? {} : { onlineEditType: body.onlineEditType }),
      ...(pair.previous ? { previousSourcePath: pair.previous.sourcePath, previous: pair.previous.routine } : {}),
      ...(pair.current ? { currentSourcePath: pair.current.sourcePath, current: pair.current.routine } : {}),
      state: available ? diff ? 'changed' : 'unchanged' : 'unavailable', diff };
  });
  if (!available) return { available, editComparisons, diff: withoutBody(header), unpairedFBD: compared !== undefined,
    reason: old.reason ?? next.reason ?? (repeated ? 'Edit body labels do not establish unique counterparts.' : 'Routine body comparison is unavailable.'),
    failed: [...(identifiable(old) ? [] : ['previous' as const]), ...(identifiable(next) ? [] : ['current' as const])] };
  if (pairs.length === 1 && editComparisons[0].onlineEditType === undefined) return { available, diff: withBody(header, compared![0]) };
  const changed = editComparisons.some(edit => edit.state === 'changed');
  return { available, editComparisons, diff: withBody({ ...header, editComparisons }, { changed, complete: true }) };
}
