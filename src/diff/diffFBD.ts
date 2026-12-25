import type {
  NormalizedFBDBody,
  NormalizedFBDSheet,
  NormalizedFBDElement,
  NormalizedFBDConnection,
  NormalizedFBDAttachment,
  PlcVendorFragment,
} from '../types';
import { logicKey } from '../names';
import type { ChangeKind, PropertyChange } from './types';

export type FBDChangeCategory = 'logic' | 'presentation' | 'unknown';
export interface FBDPropertyChange extends PropertyChange {
  category: FBDChangeCategory;
}
export interface FBDDiffDiagnostic {
  code: 'FBD_DIFF_SHEET_ID_AMBIGUOUS' | 'FBD_DIFF_ELEMENT_ID_AMBIGUOUS' | 'FBD_DIFF_SOURCE_UNAVAILABLE';
  message: string;
}
/** Physical FBDContent fragments, before dependency-derived port metadata is applied. */
export interface FBDDirectSources {
  previous?: PlcVendorFragment['value'];
  current?: PlcVendorFragment['value'];
}
export interface FBDItemDiff<T> {
  kind: ChangeKind | 'unchanged';
  /** Ambiguous items are kept individually, never silently paired or discarded. */
  ambiguous: boolean;
  categories: FBDChangeCategory[];
  oldIndex?: number;
  newIndex?: number;
  oldValue?: T;
  newValue?: T;
  propertyChanges: FBDPropertyChange[];
}
export interface FBDSheetDiff extends FBDItemDiff<NormalizedFBDSheet> {
  key: string;
  elements: FBDItemDiff<NormalizedFBDElement>[];
  connections: FBDItemDiff<NormalizedFBDConnection>[];
  attachments: FBDItemDiff<NormalizedFBDAttachment>[];
}
export interface FBDDiff {
  oldBody?: NormalizedFBDBody;
  newBody?: NormalizedFBDBody;
  hasChanges: boolean;
  /** False means identity is ambiguous; an empty result cannot establish equivalence. */
  complete: boolean;
  propertyChanges: FBDPropertyChange[];
  /** Includes unchanged sheets and elements so a viewer can render both complete versions. */
  sheets: FBDSheetDiff[];
  diagnostics: FBDDiffDiagnostic[];
}

/** Canonical decimal source identity, without converting potentially large IDs to Number. */
function numericId(value: string | undefined): string | undefined {
  return value !== undefined && /^\d+$/.test(value) ? value.replace(/^0+(?=\d)/, '') : undefined;
}
function sheetId(sheet: NormalizedFBDSheet): string | undefined {
  return sheet.number.source === 'declared' ? numericId(sheet.number.value) : undefined;
}
/** Text of a value that is equal when only the case of names differs. `exact` and the text of a text box keep their case. */
function stable(value: unknown, exact = false): string {
  if (Array.isArray(value)) return `[${value.map(item => stable(item, exact)).join(',')}]`;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stable(record[key], exact || key === 'text')}`)
      .join(',')}}`;
  }
  return JSON.stringify(typeof value === 'string' && !exact ? logicKey(value) : value) ?? 'undefined';
}

function category(path: string, presentationOnly: boolean): FBDChangeCategory {
  if (presentationOnly) return 'presentation';
  if (
    /^(position|width|text|hideDescription|visiblePins)(\.|\[|$)/.test(path) ||
    /^ports\[\d+\]\.(label|side|order|visible|defaultVisible)$/.test(path)
  )
    return 'presentation';
  if (/^(verified|reasonCodes|sourceKind)(\.|\[|$)/.test(path)) return 'unknown';
  // Unknown future fields must not be advertised as proven logic changes.
  return /^(kind|instruction|operand|name|referenceType|connectorType|autotuneTag|arrays|bindings|operation|routine|inputParameters|returnParameters|ports|from|to|fromElementId|toElementId)(\.|\[|$)/.test(
    path
  )
    ? 'logic'
    : 'unknown';
}
function properties(
  oldValue: unknown,
  newValue: unknown,
  presentationOnly = false,
  path = ''
): FBDPropertyChange[] {
  const exact = presentationOnly || path === 'text';
  if (stable(oldValue, exact) === stable(newValue, exact)) return [];
  if (oldValue && newValue && typeof oldValue === 'object' && typeof newValue === 'object') {
    if (Array.isArray(oldValue) && Array.isArray(newValue) && oldValue.length === newValue.length) {
      return oldValue.flatMap((value, index) =>
        properties(value, newValue[index], presentationOnly, `${path}[${index}]`)
      );
    }
    if (!Array.isArray(oldValue) && !Array.isArray(newValue)) {
      const oldRecord = oldValue as Record<string, unknown>;
      const newRecord = newValue as Record<string, unknown>;
      return [...new Set([...Object.keys(oldRecord), ...Object.keys(newRecord)])]
        .sort()
        .flatMap((key) =>
          properties(
            oldRecord[key],
            newRecord[key],
            presentationOnly,
            path ? `${path}.${key}` : key
          )
        );
    }
  }
  return [{ property: path, oldValue, newValue, category: category(path, presentationOnly) }];
}

interface Pair<T> {
  oldValue?: T;
  newValue?: T;
  oldIndex?: number;
  newIndex?: number;
  ambiguous: boolean;
}
function pairUnique<T>(
  oldItems: T[],
  newItems: T[],
  keyOf: (item: T) => string | undefined
): Pair<T>[] {
  const index = (items: T[]) => {
    const result = new Map<string, number[]>();
    items.forEach((item, i) => {
      const key = keyOf(item);
      if (key !== undefined) result.set(key, [...(result.get(key) ?? []), i]);
    });
    return result;
  };
  const oldKeys = index(oldItems),
    newKeys = index(newItems);
  const used = new Set<number>();
  const pairs: Pair<T>[] = newItems.map((newValue, newIndex) => {
    const key = keyOf(newValue);
    const oldIndices = key === undefined ? [] : (oldKeys.get(key) ?? []);
    const ambiguous =
      key === undefined || oldIndices.length > 1 || (newKeys.get(key)?.length ?? 0) > 1;
    const oldIndex = !ambiguous && oldIndices.length === 1 ? oldIndices[0] : undefined;
    if (oldIndex !== undefined) used.add(oldIndex);
    return {
      newValue,
      newIndex,
      oldValue: oldIndex === undefined ? undefined : oldItems[oldIndex],
      oldIndex,
      ambiguous,
    };
  });
  oldItems.forEach((oldValue, oldIndex) => {
    if (used.has(oldIndex)) return;
    const key = keyOf(oldValue);
    pairs.push({
      oldValue,
      oldIndex,
      ambiguous:
        key === undefined ||
        (oldKeys.get(key)?.length ?? 0) > 1 ||
        (newKeys.get(key)?.length ?? 0) > 1,
    });
  });
  return pairs;
}
function itemDiff<T>(
  pair: Pair<T>,
  changes = properties(pair.oldValue, pair.newValue),
  categoryWhenUnpaired: FBDChangeCategory = 'unknown'
): FBDItemDiff<T> {
  return {
    ...pair,
    categories: pair.ambiguous
      ? ['unknown']
      : pair.oldValue === undefined || pair.newValue === undefined
        ? [categoryWhenUnpaired]
        : [...new Set(changes.map((change) => change.category))],
    kind:
      pair.oldValue === undefined
        ? 'added'
        : pair.newValue === undefined
          ? 'removed'
          : changes.length
            ? 'modified'
            : 'unchanged',
    propertyChanges: pair.oldValue === undefined || pair.newValue === undefined ? [] : changes,
  };
}

/** Connections have no independent ID. Match endpoints as a multiset, preserving duplicates. */
function edgeDiffs<T>(
  oldItems: T[],
  newItems: T[],
  keyOf: (value: T) => string,
  presentationOnly = false,
  comparable: (value: T, old: boolean) => T = (value) => value
): FBDItemDiff<T>[] {
  const oldValues = oldItems.map((item) => comparable(item, true));
  const newValues = newItems.map((item) => comparable(item, false));
  const buckets = new Map<string, number[]>();
  oldValues.forEach((item, index) => {
    const key = keyOf(item);
    buckets.set(key, [...(buckets.get(key) ?? []), index]);
  });
  const used = new Set<number>();
  // Reserve every exact match before a modified edge can consume its candidate.
  const exactMatches = newValues.map((value) => {
    const candidates = buckets.get(keyOf(value)) ?? [];
    const exact = candidates.findIndex((index) => stable(oldValues[index]) === stable(value));
    return exact < 0 ? undefined : candidates.splice(exact, 1)[0];
  });
  const result = newItems.map((newValue, newIndex) => {
    const candidates = buckets.get(keyOf(newValues[newIndex])) ?? [];
    const oldIndex = exactMatches[newIndex] ?? candidates.shift();
    if (oldIndex !== undefined) used.add(oldIndex);
    return itemDiff(
      {
        newValue,
        newIndex,
        oldValue: oldIndex === undefined ? undefined : oldItems[oldIndex],
        oldIndex,
        ambiguous: false,
      },
      properties(
        oldIndex === undefined ? undefined : oldValues[oldIndex],
        newValues[newIndex],
        presentationOnly
      ),
      presentationOnly ? 'presentation' : 'logic'
    );
  });
  oldItems.forEach((oldValue, oldIndex) => {
    if (!used.has(oldIndex))
      result.push(
        itemDiff(
          { oldValue, oldIndex, ambiguous: false },
          [],
          presentationOnly ? 'presentation' : 'logic'
        )
      );
  });
  return result;
}
function compareKeys(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
function elementCategory(element: NormalizedFBDElement): FBDChangeCategory {
  return element.kind === 'text-box'
    ? 'presentation'
    : element.kind === 'placeholder'
      ? 'unknown'
      : 'logic';
}
function elementComparable(element: NormalizedFBDElement): unknown {
  if (!('ports' in element) || element.ports[0] === 'value') return { ...element, id: undefined };
  return {
    ...element,
    id: undefined,
    ports: [...element.ports].sort((a, b) =>
      compareKeys(
        stable(typeof a === 'string' ? a : [a.id, a.direction]),
        stable(typeof b === 'string' ? b : [b.id, b.direction])
      )
    ),
  };
}

type SourceObject = Record<string, unknown>;
type ElementComparable = (element: NormalizedFBDElement, old: boolean) => SourceObject | undefined;
function sourceObject(value: unknown): SourceObject | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as SourceObject : undefined;
}
function sourceArray(value: unknown): unknown[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}
function sourceString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
function sourceTokens(value: unknown): string[] {
  return sourceString(value)?.trim().split(/\s+/).filter(Boolean) ?? [];
}
function sourceBoolean(value: unknown): boolean | undefined {
  const text = sourceString(value);
  if (text !== undefined && /^(true|yes|1)$/i.test(text)) return true;
  if (text !== undefined && /^(false|no|0)$/i.test(text)) return false;
  return undefined;
}
function sourceText(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  const node = sourceObject(value);
  if (!node) return undefined;
  const direct = sourceString(node['#cdata']) ?? sourceString(node['#text'])
    ?? sourceString(sourceArray(node.Value)[0]);
  return direct ?? sourceArray(node.LocalizedText).map(sourceText).find(text => text !== undefined);
}

/** Select only fields declared in the element itself, never catalog/definition-derived ports. */
function directElementComparable(sourceKind: string, node: SourceObject): SourceObject {
  const common = {
    position: { x: sourceString(node['@_X']), y: sourceString(node['@_Y']) },
    verified: sourceBoolean(node['@_Verified']),
  };
  const visiblePins = {
    declared: Object.prototype.hasOwnProperty.call(node, '@_VisiblePins'),
    pins: sourceTokens(node['@_VisiblePins']),
  };
  const children = (name: string, fields: Record<string, string>) => sourceArray(node[name]).map(value => {
    const child = sourceObject(value) ?? {};
    return Object.fromEntries(Object.entries(fields).map(([field, attribute]) =>
      [field, sourceString(child[`@_${attribute}`])]));
  });
  switch (sourceKind) {
    case 'IRef': case 'ORef':
      return { ...common, kind: 'reference', referenceType: sourceKind === 'IRef' ? 'input' : 'output',
        operand: sourceString(node['@_Operand']), hideDescription: sourceBoolean(node['@_HideDesc']) };
    case 'ICon': case 'OCon':
      return { ...common, kind: 'connector', connectorType: sourceKind === 'ICon' ? 'input' : 'output',
        name: sourceString(node['@_Name']) };
    case 'Block':
      return { ...common, kind: 'block', instruction: sourceString(node['@_Type'])?.trim(),
        operand: sourceString(node['@_Operand']), visiblePins,
        arrays: children('Array', { name: 'Name', operand: 'Operand' }),
        hideDescription: sourceBoolean(node['@_HideDesc']), autotuneTag: sourceString(node['@_AutotuneTag']) };
    case 'AddOnInstruction':
      return { ...common, kind: 'add-on-instruction', name: sourceString(node['@_Name']) ?? '',
        operand: sourceString(node['@_Operand']), visiblePins,
        bindings: children('InOutParameter', { name: 'Name', argument: 'Argument' }) };
    case 'Function':
      return { ...common, kind: 'function', instruction: sourceString(node['@_Type'])?.trim()
        ?? sourceString(node['@_Name'])?.trim() ?? '', visiblePins };
    case 'JSR': case 'SBR': case 'RET':
      return { ...common, kind: 'routine-control', operation: sourceKind,
        routine: sourceString(node['@_Routine']),
        inputParameters: sourceTokens(sourceKind === 'RET' ? undefined : node[sourceKind === 'SBR' ? '@_Ret' : '@_In']),
        returnParameters: sourceTokens(sourceKind === 'SBR' ? undefined : node[sourceKind === 'RET' ? '@_In' : '@_Ret']) };
    case 'TextBox':
      return { ...common, kind: 'text-box', width: sourceString(node['@_Width']), text: sourceText(node.Text) };
    default:
      return { ...common, kind: 'placeholder', sourceKind };
  }
}

function directSourceSheet(source: PlcVendorFragment['value'] | undefined, index: number | undefined,
  expected: NormalizedFBDSheet | undefined): SourceObject | undefined {
  const sheet = index === undefined ? undefined : sourceObject(sourceArray(sourceObject(source)?.Sheet)[index]);
  return sheet && expected && numericId(sourceString(sheet['@_Number'])) === sheetId(expected) ? sheet : undefined;
}
function directSheetElements(sheet: SourceObject | undefined) {
  const entries = new Map<string, SourceObject[]>();
  for (const [kind, values] of Object.entries(sheet ?? {})) {
    if (kind.startsWith('@_') || kind.startsWith('#') || ['Description', 'Wire', 'FeedbackWire', 'Attachment'].includes(kind)) continue;
    for (const value of sourceArray(values)) {
      const node = sourceObject(value), id = numericId(sourceString(node?.['@_ID']));
      if (node && id !== undefined) entries.set(id, [...(entries.get(id) ?? []), directElementComparable(kind, node)]);
    }
  }
  return (element: NormalizedFBDElement): SourceObject | undefined => {
    const id = numericId(element.id), matches = id === undefined ? undefined : entries.get(id);
    return matches?.length === 1 ? matches[0] : undefined;
  };
}

/** Source IDs are only addresses. Reserve semantic matches before considering edits. */
function pairElements(oldItems: NormalizedFBDElement[], newItems: NormalizedFBDElement[],
  comparable: ElementComparable = element => elementComparable(element) as SourceObject): Pair<NormalizedFBDElement>[] {
  const sourcePairs = pairUnique(oldItems, newItems, (element) => numericId(element.id));
  const invalidOld = new Set(sourcePairs.filter((pair) => pair.ambiguous).map((pair) => pair.oldIndex));
  const invalidNew = new Set(sourcePairs.filter((pair) => pair.ambiguous).map((pair) => pair.newIndex));
  // Missing or duplicate physical evidence must not be replaced with inferred metadata.
  const unavailableIds = new Set<string | undefined>();
  oldItems.forEach((element, index) => { if (!comparable(element, true)) {
    invalidOld.add(index); unavailableIds.add(numericId(element.id));
  } });
  newItems.forEach((element, index) => { if (!comparable(element, false)) {
    invalidNew.add(index); unavailableIds.add(numericId(element.id));
  } });
  oldItems.forEach((element, index) => { if (unavailableIds.has(numericId(element.id))) invalidOld.add(index); });
  newItems.forEach((element, index) => { if (unavailableIds.has(numericId(element.id))) invalidNew.add(index); });
  const matches = new Map<number, number>(), used = new Set<number>();
  const exactKey = (element: NormalizedFBDElement, old: boolean) => stable(comparable(element, old));
  const identity = (element: NormalizedFBDElement, old: boolean, operand = true) => stable(
    Object.fromEntries(Object.entries(comparable(element, old) ?? {}).filter(([key]) =>
      ['kind', 'instruction', 'name', 'referenceType', 'connectorType', 'operation', 'sourceKind',
        'routine', 'text', ...(operand ? ['operand'] : [])].includes(key)))
  );
  const addressesByContent = (items: NormalizedFBDElement[], old: boolean) => {
    const groups = new Map<string, string[]>();
    items.forEach(element => {
      const key = identity(element, old), ids = groups.get(key) ?? [];
      ids.push(numericId(element.id) ?? '(missing)');
      groups.set(key, ids);
    });
    return new Map([...groups].map(([key, ids]) => [key, stable(ids.sort())]));
  };
  const oldAddresses = addressesByContent(oldItems, true), newAddresses = addressesByContent(newItems, false);
  // An unchanged semantic group at the same unique addresses retains correspondence
  // through real moves/metadata edits, including repeated elements.
  for (const pair of sourcePairs) {
    if (pair.ambiguous || !pair.oldValue || !pair.newValue || invalidOld.has(pair.oldIndex) || invalidNew.has(pair.newIndex)) continue;
    const key = identity(pair.oldValue, true);
    if (key === identity(pair.newValue, false) && oldAddresses.get(key) === newAddresses.get(key)) {
      matches.set(pair.newIndex!, pair.oldIndex!);
      used.add(pair.oldIndex!);
    }
  }
  for (const keyOf of [
    exactKey,
    (element: NormalizedFBDElement, old: boolean) => identity(element, old),
    (element: NormalizedFBDElement, old: boolean) => identity(element, old, false),
    (element: NormalizedFBDElement, old: boolean) => {
      const value = comparable(element, old); return stable([value?.kind, value?.position]);
    },
  ]) {
    const candidates = (items: NormalizedFBDElement[], old: boolean) => items
      .map((element, index) => ({ element, index, old }))
      .filter(({ index }) => old ? !invalidOld.has(index) && !used.has(index)
        : !invalidNew.has(index) && !matches.has(index));
    for (const pair of pairUnique(candidates(oldItems, true), candidates(newItems, false),
      (item) => keyOf(item.element, item.old))) {
      if (pair.oldValue && pair.newValue) {
        matches.set(pair.newValue.index, pair.oldValue.index);
        used.add(pair.oldValue.index);
      }
    }
  }
  // Retain same-kind edits at a source address only when the entire unique address
  // set is stable and semantic matches give no evidence of renumbering.
  if (sourcePairs.every(pair => !pair.ambiguous && pair.oldValue && pair.newValue)
    && [...matches].every(([next, old]) => numericId(oldItems[old].id) === numericId(newItems[next].id))) {
    for (const pair of sourcePairs) {
      if (invalidOld.has(pair.oldIndex) || invalidNew.has(pair.newIndex) || matches.has(pair.newIndex!) || used.has(pair.oldIndex!)
        || comparable(pair.oldValue!, true)?.kind !== comparable(pair.newValue!, false)?.kind) continue;
      matches.set(pair.newIndex!, pair.oldIndex!);
      used.add(pair.oldIndex!);
    }
  }
  const result: Pair<NormalizedFBDElement>[] = newItems.map((newValue, newIndex) => {
    const oldIndex = matches.get(newIndex);
    return { newValue, newIndex, oldIndex,
      oldValue: oldIndex === undefined ? undefined : oldItems[oldIndex],
      ambiguous: invalidNew.has(newIndex) || (oldIndex === undefined && oldItems.some(
        (element, index) => !used.has(index) && identity(element, true, false) === identity(newValue, false, false))),
    };
  });
  oldItems.forEach((oldValue, oldIndex) => {
    if (!used.has(oldIndex)) result.push({ oldValue, oldIndex,
      ambiguous: invalidOld.has(oldIndex) || newItems.some((element, index) =>
        !matches.has(index) && identity(element, false, false) === identity(oldValue, true, false)),
    });
  });
  return result;
}

/** Source evidence restricts changes to direct fields while retaining full normalized rendering context. */
export function diffFBD(oldBody?: NormalizedFBDBody, newBody?: NormalizedFBDBody, directSources?: FBDDirectSources): FBDDiff {
  const diagnostics: FBDDiffDiagnostic[] = [];
  const propertyChanges = properties(
    oldBody && { sheetSize: oldBody.sheetSize, orientation: oldBody.orientation },
    newBody && { sheetSize: newBody.sheetSize, orientation: newBody.orientation },
    true
  );
  const oldSheets = oldBody?.sheets ?? [],
    newSheets = newBody?.sheets ?? [];
  // Report a reorder separately only when both sides contain the same unique sheet identities.
  const oldOrder = oldSheets.map(sheetId),
    newOrder = newSheets.map(sheetId);
  if (
    oldOrder.every((id) => id !== undefined) &&
    newOrder.every((id) => id !== undefined) &&
    new Set(oldOrder).size === oldOrder.length &&
    new Set(newOrder).size === newOrder.length &&
    stable([...oldOrder].sort()) === stable([...newOrder].sort())
  ) {
    propertyChanges.push(...properties(oldOrder, newOrder, true, 'sheetOrder'));
  }
  const sheets = pairUnique(oldSheets, newSheets, sheetId).map<FBDSheetDiff>((pair) => {
    const { oldValue, newValue } = pair;
    const number = (newValue ?? oldValue)!.number.value;
    if (pair.ambiguous)
      diagnostics.push({
        code: 'FBD_DIFF_SHEET_ID_AMBIGUOUS',
        message: `Sheet ${number}: missing or duplicate source sheet number; versions are not paired.`,
      });
    const previousSheet = directSourceSheet(directSources?.previous, pair.oldIndex, oldValue);
    const currentSheet = directSourceSheet(directSources?.current, pair.newIndex, newValue);
    const previousSource = directSheetElements(previousSheet);
    const currentSource = directSheetElements(currentSheet);
    const comparable: ElementComparable = directSources
      ? (element, old) => (old ? previousSource : currentSource)(element)
      : element => elementComparable(element) as SourceObject;
    if (directSources && ((oldValue && !previousSheet) || (newValue && !currentSheet) || [
      ...(oldValue?.elements ?? []).filter(element => !previousSource(element)),
      ...(newValue?.elements ?? []).filter(element => !currentSource(element)),
    ].length)) diagnostics.push({ code: 'FBD_DIFF_SOURCE_UNAVAILABLE',
      message: `Sheet ${number}: missing or duplicate direct source; affected elements are not paired.` });
    const elements = pairElements(oldValue?.elements ?? [], newValue?.elements ?? [], comparable).map((elementPair) => {
      if (elementPair.ambiguous)
        diagnostics.push({
          code: 'FBD_DIFF_ELEMENT_ID_AMBIGUOUS',
          message: `Sheet ${number}: ambiguous element identity ${elementPair.newValue?.id ?? elementPair.oldValue?.id ?? '(missing)'}; elements are not paired.`,
        });
      return itemDiff(
        elementPair,
        properties(
          elementPair.oldValue && comparable(elementPair.oldValue, true),
          elementPair.newValue && comparable(elementPair.newValue, false)
        ),
        elementCategory((elementPair.newValue ?? elementPair.oldValue)!)
      );
    });
    const oldIds = new Map<string, string>(), newIds = new Map<string, string>();
    elements.forEach((element, index) => {
      if (element.ambiguous) return;
      if (element.oldValue?.id !== undefined) oldIds.set(numericId(element.oldValue.id)!, `pair-${index}`);
      if (element.newValue?.id !== undefined) newIds.set(numericId(element.newValue.id)!, `pair-${index}`);
    });
    const endpoint = (id: string, old: boolean) => (old ? oldIds : newIds).get(numericId(id)!)
      ?? `unresolved:${numericId(id) ?? id}`;
    const connections = edgeDiffs(
      oldValue?.connections ?? [],
      newValue?.connections ?? [],
      (connection) => stable([connection.kind, connection.from, connection.to]),
      false,
      (connection, old) => ({ ...connection,
        from: { ...connection.from, elementId: endpoint(connection.from.elementId, old) },
        to: { ...connection.to, elementId: endpoint(connection.to.elementId, old) },
      })
    );
    const attachments = edgeDiffs(
      oldValue?.attachments ?? [],
      newValue?.attachments ?? [],
      (attachment) => stable([attachment.fromElementId, attachment.toElementId]),
      true,
      (attachment, old) => ({ ...attachment,
        fromElementId: endpoint(attachment.fromElementId, old),
        toElementId: endpoint(attachment.toElementId, old),
      })
    );
    const changes = properties(
      oldValue && {
        name: oldValue.name,
        descriptions: oldValue.descriptions,
        number: oldValue.number,
      },
      newValue && {
        name: newValue.name,
        descriptions: newValue.descriptions,
        number: newValue.number,
      },
      true
    );
    const sheet = itemDiff(pair, changes, 'presentation');
    sheet.categories = [
      ...new Set([
        ...sheet.categories,
        ...elements.flatMap((item) => item.categories),
        ...connections.flatMap((item) => item.categories),
        ...attachments.flatMap((item) => item.categories),
      ]),
    ];
    if (
      sheet.kind === 'unchanged' &&
      [...elements, ...connections, ...attachments].some((item) => item.kind !== 'unchanged')
    )
      sheet.kind = 'modified';
    return {
      ...sheet,
      key: `old-${pair.oldIndex ?? 'none'}-new-${pair.newIndex ?? 'none'}`,
      elements,
      connections,
      attachments,
    };
  });
  return {
    oldBody,
    newBody,
    hasChanges: propertyChanges.length > 0 || sheets.some((sheet) => sheet.kind !== 'unchanged'),
    complete: diagnostics.length === 0,
    propertyChanges,
    sheets,
    diagnostics,
  };
}
