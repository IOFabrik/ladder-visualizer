import type { PlcResource, PlcSourceElement } from '../types';
import type { DocumentIndex } from '../source-elements';
import { compareRoutineBodies, diffRoutineHeader, labelKey, separateBodies, type RoutineBodies, type RoutineBody, type RoutineBodyComparison } from './diffRoutines';

export type RoutineResource = Extract<PlcResource, { kind: 'routine' }>;
const bodyNames = ['RLLContent', 'STContent', 'FBDContent'];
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

/** Give each body of a routine its place in the source. A body that the source does not confirm makes the comparison unavailable. */
function sourceBodies(index: DocumentIndex | undefined, resource: RoutineResource | undefined): RoutineBodies {
  if (!resource) return { bodies: [], available: true };
  if (!index?.recorded || index.resourcesByPath().get(resource.sourcePath)?.filter(item => item.kind === 'routine'
    && item.id === resource.id && item.data === resource.data).length !== 1
    || index.element(resource.sourcePath)?.name !== 'Routine') {
    return { bodies: [], available: false, reason: 'Routine source ownership is unavailable.' };
  }
  const { type } = resource.data;
  const children = (index.childrenByPath().get(resource.sourcePath) ?? []).filter(item => bodyNames.includes(item.name));
  const sources = children.map<RoutineBody>(({ sourcePath, attributes }) => ({ sourcePath,
    ...(Object.prototype.hasOwnProperty.call(attributes, 'OnlineEditType') ? { onlineEditType: attributes.OnlineEditType } : {}) }));
  const unavailable = (reason: string): RoutineBodies => ({ bodies: sources, available: false, reason });
  if (!['RLL', 'ST', 'FBD'].includes(type) || children.length === 0 || children.some(item => item.name !== `${type}Content`)
    || new Set(children.map(item => item.sourcePath)).size !== children.length) {
    return unavailable('The exported routine body is unavailable or unsupported.');
  }
  if (index.resourceForeign(resource) || index.foreignElements().some(header =>
    children.some(body => comparedBodyElement(header, body)))) {
    return unavailable('The routine body contains XML in a foreign namespace.');
  }
  const bodies = separateBodies(resource.data);
  if (bodies.length !== sources.length || bodies.some((body, position) => labelKey(body) !== labelKey(sources[position]))) {
    return unavailable('The routine does not hold the exported edit bodies.');
  }
  if (type !== 'FBD') return { bodies: bodies.map((body, position) => ({ ...body, ...sources[position] })), available: true };
  const fragments = sources.map(({ sourcePath }) => index.fragmentsByPath().get(sourcePath!));
  if (fragments.some(found => found?.length !== 1) || bodies.some(body => !body.routine?.fbd)) return unavailable('Direct FBD source is unavailable.');
  return { bodies: bodies.map((body, position) => ({ ...body, ...sources[position], fragment: fragments[position]![0].value })), available: true };
}

/** Compare the bodies of a routine that two documents hold. */
export function compareRoutineSources(previousIndex: DocumentIndex | undefined, currentIndex: DocumentIndex | undefined,
  previous: RoutineResource | undefined, current: RoutineResource | undefined): RoutineBodyComparison {
  if (!previous && !current) return { available: true };
  return compareRoutineBodies(diffRoutineHeader(previous?.data, current?.data), sourceBodies(previousIndex, previous), sourceBodies(currentIndex, current));
}
