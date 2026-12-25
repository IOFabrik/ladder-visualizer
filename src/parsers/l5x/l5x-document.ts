import type {
  NormalizedController,
  PlcDocument,
  PlcEncodedData,
  PlcResource,
  PlcResourceData,
  PlcResourceRole,
  PlcExportTarget,
  ParsedXmlValue,
  PlcVendorFragment,
  PlcSourceElement,
} from '../../types/normalized';
import type { L5XContent } from './l5x-types';
import { fieldOf, PROGRAM_FIELDS, TAG_FIELDS, TASK_EVENT_FIELDS, TASK_FIELDS, TREND_FIELDS, TREND_PEN_FIELDS } from './fields';
import { createParseError, type ParseError } from '../parse-error';
import { childPath } from './read-xml';

type Node = Record<string, unknown>;
/** The path of an attribute or text. Its key is the one of the grouped XML, such as `@_Name` or `#cdata`. */
const leafPath = (path: string, key: string): string => path + (key.startsWith('@_') ? `/@${key.slice(2)}` : `/${key}`);
/** Source values that a normalized field spells in another way. */
const translated: Record<string, string> = {
  'Read/Write': 'ReadWrite',
  'Read Only': 'ReadOnly',
  Standard: 'BuiltIn',
  ProductDefined: 'BuiltIn',
  CONTINUOUS: 'Continuous',
  PERIODIC: 'Periodic',
  EVENT: 'Event',
  N: 'Normal',
  E: 'Empty',
  D: 'Delete',
  I: 'Insert',
  ID: 'InsertDirect',
  R: 'Replace',
  RD: 'ReplaceDirect',
};
const rootPath = '/RSLogix5000Content';
const targetKinds: Record<PlcExportTarget, PlcResource['kind']> = {
  Controller: 'controller',
  Program: 'program',
  Routine: 'routine',
  Rung: 'rung',
  Tag: 'tag',
  DataType: 'dataType',
  AddOnInstructionDefinition: 'aoi',
  Module: 'module',
};
export const L5X_TARGET_TYPES = Object.keys(targetKinds);
export class L5XDocumentError extends Error {
  constructor(readonly issue: ParseError) {
    super(issue.message);
  }
}
function targetError(message: string, code: string, attribute = 'TargetName'): never {
  throw new L5XDocumentError(
    createParseError(message, { code, location: { path: `${rootPath}/@${attribute}` } })
  );
}
function node(value: unknown): Node {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Node)
    : {};
}
function array(value: unknown): unknown[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}
function role(value: unknown): PlcResourceRole | undefined {
  return value === 'Target'
    ? 'target'
    : value === 'Context'
      ? 'context'
      : value === 'Reference'
        ? 'reference'
        : undefined;
}

/** Build resource wrappers over the same finalized objects used by compatibility callers. */
export function l5xToDocument(
  xml: L5XContent,
  controller: NormalizedController,
  encodedData: PlcEncodedData[] = [],
  sourceElements: PlcSourceElement[] = []
): PlcDocument {
  const root = xml.RSLogix5000Content;
  const doc: PlcDocument = {
    source: {
      format: 'l5x',
      schemaRevision: root['@_SchemaRevision'],
      softwareRevision: root['@_SoftwareRevision'],
      targetType: root['@_TargetType'],
      targetName: root['@_TargetName'],
      ...(root['@_TargetCount'] !== undefined ? { targetCount: root['@_TargetCount'] } : {}),
      ...(root['@_ContainsContext'] !== undefined
        ? { containsContext: root['@_ContainsContext'] === 'true' }
        : {}),
    },
    resources: [],
    sourceElements,
    encodedData,
    targetIds: [],
    fragments: [],
    mappings: [],
  };
  const explicitRoles = new Map<string, PlcResourceRole>();
  const resourceNodes = new Map<string, Node>();

  function add<K extends keyof PlcResourceData>(
    kind: K,
    value: unknown,
    data: PlcResourceData[K],
    path: string,
    ownerId?: string,
    containerUse?: unknown
  ) {
    const source = node(value);
    const explicit = role(source['@_Use'] ?? containerUse);
    if (explicit) explicitRoles.set(path, explicit);
    resourceNodes.set(path, source);
    doc.resources.push({
      kind,
      data,
      id: path,
      sourcePath: path,
      ownerId,
      role: explicit ?? 'context',
    } as PlcResource);
    const collection = <C extends keyof PlcResourceData>(
      container: string,
      element: string,
      childKind: C,
      normalized: PlcResourceData[C][]
    ) => {
      const wrapper = node(source[container]), wrapperPath = childPath(path, container, 1);
      const ordinary = array(wrapper[element]);
      ordinary.forEach((item, index) => {
        if (normalized[index])
          add(
            childKind,
            item,
            normalized[index],
            childPath(wrapperPath, element, index + 1),
            path,
            wrapper['@_Use']
          );
      });
    };
    if (kind === 'controller') {
      const c = data as NormalizedController;
      collection('DataTypes', 'DataType', 'dataType', c.dataTypes);
      collection('Modules', 'Module', 'module', c.modules);
      collection('AddOnInstructionDefinitions', 'AddOnInstructionDefinition', 'aoi', c.aois);
      collection('Tags', 'Tag', 'tag', c.tags);
      collection('Programs', 'Program', 'program', c.programs);
    } else if (kind === 'program') {
      const p = data as PlcResourceData['program'];
      collection('Tags', 'Tag', 'tag', p.tags);
      collection('Routines', 'Routine', 'routine', p.routines);
    } else if (kind === 'aoi') {
      collection('Routines', 'Routine', 'routine', (data as PlcResourceData['aoi']).routines);
    } else if (kind === 'routine') {
      const routine = data as PlcResourceData['routine'];
      let rungIndex = 0;
      array(source.RLLContent).forEach((body, bodyIndex) => {
        const bodyPath = childPath(path, 'RLLContent', bodyIndex + 1);
        array(node(body).Rung).forEach((rung, index) => {
          const normalized = routine.rungs[rungIndex++];
          if (normalized)
            add(
              'rung',
              rung,
              normalized,
              childPath(bodyPath, 'Rung', index + 1),
              path,
              node(body)['@_Use']
            );
        });
      });
    }
  }
  add('controller', root.Controller, controller, `${rootPath}/Controller[1]`);
  const resourceCandidates = doc.resources
    .filter((resource) => resource.kind === targetKinds[doc.source.targetType])
    .map((resource) => ({
      id: resource.id,
      name: resourceNodes.get(resource.id)?.['@_Name'],
      explicit: explicitRoles.get(resource.id),
    }));
  const encodedCandidates = doc.encodedData
    .filter(({ attributes }) => attributes.EncodedType === doc.source.targetType)
    .map(({ sourcePath, attributes }) => ({ id: sourcePath, name: attributes.Name, explicit: role(attributes.Use) }));
  const eligible = [...resourceCandidates, ...encodedCandidates]
    .filter((candidate) => !candidate.explicit || candidate.explicit === 'target');
  let selected = eligible.filter((candidate) => candidate.explicit === 'target');
  if (!selected.length) {
    selected = doc.source.containsContext === false
      ? eligible
      : eligible.filter((candidate) => candidate.name === doc.source.targetName);
    if (!selected.length && eligible.length === 1) selected = eligible;
    if (selected.length > 1 && doc.source.containsContext !== false &&
      doc.source.targetCount !== String(selected.length)) {
      targetError(
        'More than one item matches the export target. Supply an unambiguous export.',
        'AMBIGUOUS_L5X_TARGET'
      );
    }
  }
  if (!selected.length) {
    targetError(
      eligible.length
        ? 'The export target cannot be selected unambiguously.'
        : 'The declared export target is absent.',
      eligible.length ? 'AMBIGUOUS_L5X_TARGET' : 'MISSING_L5X_TARGET'
    );
  }
  if (
    doc.source.targetCount !== undefined &&
    (!/^\d+$/.test(doc.source.targetCount) ||
      BigInt(doc.source.targetCount) !== BigInt(selected.length))
  ) {
    targetError(
      'TargetCount does not match the selected export resources.',
      'INVALID_FIELD_TYPE',
      'TargetCount'
    );
  }
  doc.targetIds = selected.map((candidate) => candidate.id);
  const selectedIdSet = new Set(doc.targetIds);
  const roles = new Map<string, PlcResourceRole>();
  for (const resource of doc.resources) {
    resource.role = selectedIdSet.has(resource.id)
      ? 'target'
      : (explicitRoles.get(resource.id) ??
        (resource.ownerId ? roles.get(resource.ownerId) : undefined) ??
        'context');
    // A component export's controller is the containing envelope, not the selected component.
    if (resource.kind === 'controller' && doc.source.targetType !== 'Controller')
      resource.role = 'context';
    roles.set(resource.id, resource.role);
  }
  accountSource(doc, node(root));
  return doc;
}

/** Where the controller keeps each task, trend and watch list element. `$1` is the index of the first position in the path. */
const controllerFields = [
  [/\/Tasks\[1\]\/Task\[(\d+)\]$/, 'tasks.$1.', TASK_FIELDS],
  [/\/Tasks\[1\]\/Task\[(\d+)\]\/EventInfo\[1\]$/, 'tasks.$1.event.', TASK_EVENT_FIELDS],
  [/\/Tasks\[1\]\/Task\[(\d+)\]\/ScheduledPrograms\[1\]\/ScheduledProgram\[(\d+)\]$/, 'tasks.$1.scheduledProgramNames.$2',
    (name: string) => name === 'Name' ? '' : undefined],
  [/\/Trends\[1\]\/Trend\[(\d+)\]$/, 'trends.$1.', TREND_FIELDS],
  [/\/Trends\[1\]\/Trend\[(\d+)\]\/Pens\[1\]\/Pen\[(\d+)\]$/, 'trends.$1.pens.$2.', TREND_PEN_FIELDS],
  [/\/QuickWatchLists\[1\]\/QuickWatchList\[(\d+)\]$/, 'quickWatchLists.$1.', { Name: ['name', 'text'] }],
  [/\/QuickWatchLists\[1\]\/QuickWatchList\[(\d+)\]\/WatchTag\[(\d+)\]$/, 'quickWatchLists.$1.watchTags.$2.',
    { Specifier: ['specifier', 'text'], Scope: ['scope', 'text'] }],
] as const;

/** Only claim leaves whose concrete normalized destination exists. Everything else survives. */
function accountSource(doc: PlcDocument, root: Node): void {
  const byPath = new Map(doc.resources.map((r) => [r.sourcePath, r]));
  const rootAttributes: Record<string, string> = {
    SchemaRevision: 'schemaRevision',
    SoftwareRevision: 'softwareRevision',
    TargetName: 'targetName',
    TargetType: 'targetType',
    TargetCount: 'targetCount',
    ContainsContext: 'containsContext',
  };
  const attributes: Partial<Record<PlcResource['kind'], Record<string, string>>> = {
    controller: {
      Name: 'name',
      ProjectSN: 'serialNumber',
      CommPath: 'commPath',
      ProcessorType: 'processorType',
    },
    routine: { Name: 'name', Type: 'type' },
    rung: { Number: 'number', Type: 'type' },
    dataType: { Name: 'name', Class: 'class' },
    aoi: {
      Name: 'name',
      Class: 'class',
      Revision: 'revision',
      RevisionExtension: 'revisionExtension',
      Vendor: 'vendor',
    },
    module: {
      Name: 'name',
      CatalogNumber: 'catalogNumber',
      ParentModule: 'parentModuleName',
      ParentModPortId: 'parentPortId',
    },
  };
  const children: Record<string, string[]> = {
    RSLogix5000Content: ['Controller'],
    Controller: [
      'DataTypes',
      'Modules',
      'AddOnInstructionDefinitions',
      'Tags',
      'Programs',
      'Tasks',
      'Trends',
      'QuickWatchLists',
    ],
    DataTypes: ['DataType'],
    Modules: ['Module'],
    AddOnInstructionDefinitions: ['AddOnInstructionDefinition'],
    Tags: ['Tag'],
    Programs: ['Program'],
    Program: ['Tags', 'Routines'],
    Tasks: ['Task'],
    Task: ['EventInfo', 'ScheduledPrograms'],
    ScheduledPrograms: ['ScheduledProgram'],
    Trends: ['Trend'],
    Trend: ['Description', 'Template', 'Pens'],
    Pens: ['Pen'],
    Pen: ['Description'],
    QuickWatchLists: ['QuickWatchList'],
    QuickWatchList: ['WatchTag'],
    AddOnInstructionDefinition: ['Routines'],
    Routines: ['Routine'],
    Routine: ['RLLContent', 'STContent'],
    RLLContent: ['Rung'],
    STContent: ['Line'],
    Module: ['Communications'],
    Communications: ['Connections'],
    Connections: ['Connection'],
  };
  const representationElements = new Set([
    'Description',
    'Comment',
    'Members',
    'Ports',
    'EKey',
    'Parameters',
    'LocalTags',
    'InputTag',
    'OutputTag',
  ]);
  const attributeField = (kind: PlcResource['kind'], name: string) => kind === 'program' ? fieldOf(PROGRAM_FIELDS, name)
    : kind === 'tag' ? fieldOf(TAG_FIELDS, name) : attributes[kind]?.[name];
  function preserve(value: unknown, path: string, reason: PlcVendorFragment['reason']) {
    doc.fragments.push({ path, reason, value: value as ParsedXmlValue });
  }
  function mapping(
    value: unknown,
    sourcePath: string,
    field: string | undefined,
    resource?: PlcResource
  ): boolean {
    if (!field) return false;
    const target = resource?.data ?? doc.source;
    const destination = field
      .split('.')
      .reduce<unknown>(
        (item, key) => (item != null ? (item as Record<string, unknown>)[key] : undefined),
        target
      );
    if (destination === undefined || typeof value === 'object') return false;
    // Do not let a normalizer's fallback silently consume an unknown source value.
    const equivalent =
      destination === value ||
      (typeof destination === 'string' && translated[String(value)] === destination) ||
      (typeof destination === 'boolean' &&
        typeof value === 'string' &&
        /^(true|false|yes|no|0|1)$/i.test(value) &&
        /^(true|yes|1)$/i.test(value) === destination) ||
      (typeof destination === 'number' &&
        Number.isSafeInteger(destination) &&
        Number(value) === destination);
    if (!equivalent) return false;
    doc.mappings.push({ sourcePath, ...(resource ? { resourceId: resource.id } : {}), field });
    return true;
  }
  function text(value: unknown, path: string, field: string, resource: PlcResource) {
    let mapped = false;
    function visitText(item: unknown, itemPath: string) {
      if (typeof item === 'string') {
        if (!mapped && mapping(item, itemPath, field, resource)) mapped = true;
        else preserve(item, itemPath, 'source-representation');
        return;
      }
      for (const [key, child] of Object.entries(node(item))) {
        if (key === '#text' || key === '#cdata') {
          const textPath = leafPath(itemPath, key);
          if (!mapped && mapping(child, textPath, field, resource)) mapped = true;
          else preserve(child, textPath, 'source-representation');
        } else if (
          key === 'Value' ||
          key === 'LocalizedDescription' ||
          key === 'LocalizedRevisionNote'
        ) {
          array(child).forEach((nested, index) => {
            visitText(nested, childPath(itemPath, key, index + 1));
          });
        } else {
          preserve(child, leafPath(itemPath, key), 'source-representation');
        }
      }
    }
    visitText(value, path);
  }
  const lineIndices = new Map<string, number>();
  /** The field of a controller that holds a task, trend, pen or watch list attribute or description. */
  function controllerField(path: string, name: string): string | undefined {
    for (const [pattern, prefix, fields] of controllerFields) {
      const match = pattern.exec(path);
      if (!match) continue;
      const field = typeof fields === 'function' ? fields(name) : fieldOf(fields, name);
      return field === undefined ? undefined : prefix.replace(/\$(\d)/g, (_, group) => String(Number(match[group]) - 1)) + field;
    }
    return undefined;
  }
  function walk(value: unknown, path: string, element: string, owner?: PlcResource) {
    const resource = byPath.get(path);
    const currentOwner = resource ?? owner;
    if (typeof value === 'string') {
      // An empty collection/body is still represented as an inspectable source fragment.
      preserve(value, path, 'source-representation');
      return;
    }
    const source = node(value);
    for (const [key, child] of Object.entries(source)) {
      if (key.startsWith('@_')) {
        const name = key.slice(2);
        const attrPath = leafPath(path, key);
        const field =
          path === rootPath
            ? rootAttributes[name]
            : resource
              ? attributeField(resource.kind, name)
              : currentOwner?.kind === 'controller'
                ? controllerField(path, name)
                : undefined;
        if (!mapping(child, attrPath, field, resource ?? currentOwner))
          preserve(child, attrPath, 'source-representation');
      } else if (key.startsWith('#')) {
        preserve(child, leafPath(path, key), 'source-representation');
      } else {
        array(child).forEach((item, index) => {
          const itemPath = childPath(path, key, index + 1);
          if (
            resource &&
            (key === 'Description' ||
              key === 'Comment' ||
              (resource.kind === 'rung' && key === 'Text') ||
              (resource.kind === 'aoi' &&
                (key === 'RevisionNote' || key === 'AdditionalHelpText')))
          ) {
            text(
              item,
              itemPath,
              key === 'Text'
                ? 'raw'
                : key === 'Comment'
                  ? 'comment'
                  : key === 'RevisionNote'
                    ? 'revisionNote'
                    : key === 'AdditionalHelpText'
                      ? 'helpText'
                      : 'description',
              resource
            );
          } else if (
            key === 'Description' &&
            currentOwner?.kind === 'controller'
          ) {
            const field = controllerField(path, key);
            if (field) text(item, itemPath, field, currentOwner);
            else preserve(item, itemPath, 'source-representation');
          } else if (
            element === 'Trend' &&
            key === 'Template' &&
            currentOwner?.kind === 'controller'
          ) {
            preserve(item, itemPath, 'source-representation');
          } else if (
            element === 'STContent' &&
            key === 'Line' &&
            currentOwner?.kind === 'routine'
          ) {
            const lineIndex = lineIndices.get(currentOwner.id) ?? 0;
            lineIndices.set(currentOwner.id, lineIndex + 1);
            const prefix = `stContent.${lineIndex}`;
            for (const [lineKey, lineValue] of Object.entries(node(item))) {
              const linePath = leafPath(itemPath, lineKey);
              const field =
                lineKey === '@_Number'
                  ? `${prefix}.number`
                  : lineKey === '#text' || lineKey === '#cdata'
                    ? `${prefix}.text`
                    : undefined;
              if (!mapping(lineValue, linePath, field, currentOwner))
                preserve(lineValue, linePath, 'source-representation');
            }
            if (typeof item === 'string') preserve(item, itemPath, 'source-representation');
          } else if (
            key === 'FBDContent' &&
            currentOwner?.kind === 'routine' &&
            currentOwner.data.fbd !== undefined
          ) {
            preserve(item, itemPath, 'source-representation');
          } else if (children[element]?.includes(key)) {
            walk(item, itemPath, key, currentOwner);
          } else {
            const protectedContent = ['ExternalContent', 'EncodedData', 'EncryptedData'].includes(
              key
            );
            const normalizedTagRepresentation =
              currentOwner?.kind === 'tag' && ['Comments', 'Data', 'ForceData'].includes(key);
            preserve(
              item,
              itemPath,
              protectedContent
                ? 'protected'
                : normalizedTagRepresentation || representationElements.has(key)
                  ? 'source-representation'
                  : 'unmodeled'
            );
          }
        });
      }
    }
  }
  walk(root, rootPath, 'RSLogix5000Content');
}
