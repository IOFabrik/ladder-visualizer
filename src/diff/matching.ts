/**
 * Diff matching utilities — match entities between old/new controllers by stable keys.
 *
 * These are pure helper functions used by the main diffControllers engine.
 */

import { nameKey } from '../names';
import type { CorrespondenceIssue, PropertyChange } from './types';

/**
 * Match two arrays of entities by a key extractor function.
 * Retains established changes, matched pairs, and unresolved occurrences.
 */
export interface MatchResult<T> {
  added: T[];
  removed: T[];
  matched: Array<{ oldItem: T; newItem: T }>;
  uncertain: Array<{
    key?: string;
    reason: 'duplicate-key' | 'missing-key';
    oldItems: T[];
    newItems: T[];
  }>;
}

/**
 * Match established names, in any letter case, without assigning unresolved entities by position.
 * Duplicate names require a unique unchanged source signature on both sides.
 * Missing identities and unresolved duplicate groups retain every occurrence.
 */
export function matchByKey<T>(
  oldItems: T[],
  newItems: T[],
  keyFn: (item: T) => string | undefined | null,
): MatchResult<T> {
  const oldMap = new Map<string, number[]>(), newMap = new Map<string, number[]>();
  const missingOld: number[] = [], missingNew: number[] = [];
  for (const [items, groups, missing] of [
    [oldItems, oldMap, missingOld], [newItems, newMap, missingNew],
  ] as const) {
    for (const [index, item] of items.entries()) {
      const name = keyFn(item);
      if (typeof name !== 'string' || name === '') {
        missing.push(index);
        continue;
      }
      const key = nameKey(name);
      const indices = groups.get(key) ?? [];
      indices.push(index);
      groups.set(key, indices);
    }
  }

  const matches = new Map<number, number>();
  const unresolvedOld = new Set(missingOld), unresolvedNew = new Set(missingNew);
  const uncertain: MatchResult<T>['uncertain'] = [];
  const signatures = (items: T[], indices: number[]) => {
    const groups = new Map<string, number[]>();
    for (const index of indices) {
      const signature = sourceSignature(items[index]);
      if (signature === undefined) continue;
      const occurrences = groups.get(signature) ?? [];
      occurrences.push(index);
      groups.set(signature, occurrences);
    }
    return groups;
  };
  for (const [key, newer] of newMap) {
    const older = oldMap.get(key) ?? [];
    if (!older.length) continue;
    if (older.length === 1 && newer.length === 1) {
      matches.set(newer[0], older[0]);
      continue;
    }
    const oldSignatures = signatures(oldItems, older), newSignatures = signatures(newItems, newer);
    for (const [signature, newIndices] of newSignatures) {
      const oldIndices = oldSignatures.get(signature);
      if (oldIndices?.length === 1 && newIndices.length === 1) matches.set(newIndices[0], oldIndices[0]);
    }
    const pairedOld = new Set(newer.map(index => matches.get(index)));
    const pendingOld = older.filter(index => !pairedOld.has(index));
    const pendingNew = newer.filter(index => !matches.has(index));
    if (pendingOld.length && pendingNew.length) {
      pendingOld.forEach(index => unresolvedOld.add(index));
      pendingNew.forEach(index => unresolvedNew.add(index));
      uncertain.push({ key: keyFn(newItems[newer[0]])!, reason: 'duplicate-key',
        oldItems: pendingOld.map(index => oldItems[index]), newItems: pendingNew.map(index => newItems[index]) });
    }
  }

  // A missing identity may be an otherwise unmatched named counterpart on the
  // opposite side. Keep established pairs and existing duplicate groups intact.
  const pairedOld = new Set(matches.values());
  const unknownOld = new Set(missingOld), unknownNew = new Set(missingNew);
  if (missingNew.length) for (const index of oldItems.keys()) {
    if (!pairedOld.has(index) && !unresolvedOld.has(index)) {
      unknownOld.add(index); unresolvedOld.add(index);
    }
  }
  if (missingOld.length) for (const index of newItems.keys()) {
    if (!matches.has(index) && !unresolvedNew.has(index)) {
      unknownNew.add(index); unresolvedNew.add(index);
    }
  }
  if (missingOld.length || missingNew.length) uncertain.unshift({
    reason: 'missing-key', oldItems: oldItems.filter((_item, index) => unknownOld.has(index)),
    newItems: newItems.filter((_item, index) => unknownNew.has(index)),
  });

  const added: T[] = [], matched: MatchResult<T>['matched'] = [];
  for (const [index, item] of newItems.entries()) {
    const oldIndex = matches.get(index);
    if (oldIndex !== undefined) matched.push({ oldItem: oldItems[oldIndex], newItem: item });
    else if (!unresolvedNew.has(index)) added.push(item);
  }
  const removed = oldItems.filter((_item, index) => !pairedOld.has(index) && !unresolvedOld.has(index));
  return { added, removed, matched, uncertain };
}

/** Match entities by name and record the names that do not establish unique counterparts. */
export function matchEntities<T extends CorrespondenceIssue['oldItems'][number]>(
  oldItems: T[], newItems: T[], keyFn: (item: T) => string,
  correspondence: CorrespondenceIssue[], collection: string, owner?: CorrespondenceIssue['owner'],
) {
  const result = matchByKey(oldItems, newItems, keyFn);
  for (const group of result.uncertain) correspondence.push({
    collection, ...(owner ? { owner } : {}), ...group,
  });
  return result;
}

/**
 * Compare normalized values, ignoring object key order while retaining array order.
 */
export function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === b || a == null && b == null) return true;
  return isObject(a) && isObject(b) && sameContent(a, b);
}

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;

/** Normalized values are plain data without cycles. A field that is undefined counts as absent. */
function sameContent(a: object, b: object): boolean {
  if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, index) => sameNested(item, b[index]));
  }
  const left = a as Record<string, unknown>, right = b as Record<string, unknown>;
  const keys = Object.keys(left).filter(key => left[key] !== undefined);
  return keys.length === Object.keys(right).filter(key => right[key] !== undefined).length
    && keys.every(key => Object.prototype.hasOwnProperty.call(right, key) && sameNested(left[key], right[key]));
}

const sameNested = (a: unknown, b: unknown): boolean =>
  a === b || Object.is(a, b) || isObject(a) && isObject(b) && sameContent(a, b);

function sortObjectKeys(_key: string, value: unknown): unknown {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
  const record = value as Record<string, unknown>;
  return Object.fromEntries(Object.keys(record).sort().map((key) => [key, record[key]]));
}

// Derived metadata must never establish duplicate source identity.
function sourceSignature(value: unknown): string | undefined {
  try { return JSON.stringify(value, sourceObjectKeys); }
  catch { return undefined; }
}

function sourceObjectKeys(key: string, value: unknown): unknown {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
  const record = value as Record<string, unknown>;
  const instruction = typeof record.mnemonic === 'string' && Array.isArray(record.operands);
  const rung = typeof record.raw === 'string' && Array.isArray(record.instructions) && Array.isArray(record.elements);
  const moduleNode = typeof record.id === 'number' && typeof record.inhibited === 'boolean'
    && Array.isArray(record.ports) && Array.isArray(record.connections);
  const source = Object.fromEntries(Object.entries(record).filter(([name]) =>
    !(instruction && (name === 'binding' || name === 'category')) && !(rung && name === 'diagnostics')
    && !(moduleNode && (name === 'id' || name === 'category'))));
  return sortObjectKeys(key, source);
}

/** Fields that refer to something by its name. The name that an item declares for itself is not one of them. */
const references = new Set(['aliasFor', 'dataType', 'executingTaskName', 'faultRoutineName', 'mainRoutineName',
  'operand', 'parentModuleName', 'preStateRoutineName', 'scheduledProgramNames', 'storageTarget', 'tag']);
/** The value with every name in one letter case. Inside a value, a member name is a reference too. */
function foldReferences(value: unknown, field: string, nested = false): unknown {
  if (typeof value === 'string') return references.has(field) || nested && field === 'name' ? nameKey(value) : value;
  if (Array.isArray(value)) return value.map(item => foldReferences(item, field, nested));
  if (value === null || typeof value !== 'object' || value instanceof Date) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, foldReferences(item, key, true)]));
}

/**
 * Compare specific properties of two objects and return a list of changes.
 * Only the listed property names are compared. A reference in another letter case is not a change.
 */
export function diffProperties<T extends object>(
  oldObj: T,
  newObj: T,
  properties: readonly (keyof T & string)[],
): PropertyChange[] {
  const changes: PropertyChange[] = [];

  for (const prop of properties) {
    const oldVal = oldObj[prop];
    const newVal = newObj[prop];
    if (!valuesEqual(oldVal, newVal) && !valuesEqual(foldReferences(oldVal, prop), foldReferences(newVal, prop))) {
      changes.push({ property: prop, oldValue: oldVal, newValue: newVal });
    }
  }

  return changes;
}
