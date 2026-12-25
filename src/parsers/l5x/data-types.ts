import { nameKey } from '../../names';
import type { L5XDataType, L5XDataTypes, L5XMember, L5XModule, L5XModules } from './l5x-types';
import { ensureArray, extractText, parseBoolean } from './l5x-types';
import type {
  DataTypeClass, DataTypeUsage, NormalizedAOI, NormalizedDataType, NormalizedDataTypeMember,
  NormalizedDecoratedTagValue, NormalizedModule, NormalizedProgram, NormalizedTag, NormalizedTagData,
} from '../../types/normalized';
import { withPredefinedDataTypes } from '../../data-types/predefined';
import { parseIntegerList, parseOptionalInteger } from './values';
import { normalizeExternalAccess, normalizeTagData } from './tags';
import { normalizeModules } from './modules';

export function normalizeDataTypes(dataTypes: L5XDataTypes | undefined): NormalizedDataType[] {
  if (!dataTypes) return [];

  const types = ensureArray(dataTypes.DataType);
  const usage = dataTypes['@_Use'] as DataTypeUsage | undefined;

  return types.map((dt) => normalizeDataType(dt, usage));
}

export function normalizeDataType(dt: L5XDataType, usage?: DataTypeUsage): NormalizedDataType {
  const classMap: Record<string, DataTypeClass> = {
    User: 'User',
    ProductDefined: 'BuiltIn',
    Standard: 'BuiltIn',
  };

  // Use the data type's class attribute - context/module-defined info is in the usage field
  const dataTypeClass = classMap[dt['@_Class']] || 'Unknown';

  return {
    name: dt['@_Name'],
    family: dt['@_Family'],
    class: dataTypeClass,
    category: dt['@_Family'] === 'StringFamily' ? 'String' : 'UserDefined',
    resolution: 'Declared',
    members: normalizeMembers(dt.Members?.Member),
    description: extractText(dt.Description),
    usage: usage,
    provenance: [`DataTypes/${dt['@_Name']}`],
  };
}

function normalizeMembers(
  members: L5XMember | L5XMember[] | undefined
): NormalizedDataTypeMember[] {
  const memberArray = ensureArray(members);
  return memberArray.map(normalizeMember);
}

function normalizeMember(m: L5XMember): NormalizedDataTypeMember {
  const dimensions = parseIntegerList(m['@_Dimension']).filter((dimension) => dimension > 0);
  return {
    name: m['@_Name'],
    dataType: m['@_DataType'],
    dimension: dimensions[0] ?? 0,
    dimensions,
    radix: m['@_Radix'] !== 'NullType' ? m['@_Radix'] : undefined,
    hidden: parseBoolean(m['@_Hidden']),
    storageTarget: m['@_Target'],
    bitNumber: parseOptionalInteger(m['@_BitNumber']),
    externalAccess: normalizeExternalAccess(m['@_ExternalAccess'] ?? 'Read/Write'),
    description: extractText(m.Description),
  };
}

/** Reuse the same AOI interface schema for eager and selected datatype catalogs. */
export function createAOIDataType(aoi: Pick<NormalizedAOI, 'name' | 'description' | 'parameters'>): NormalizedDataType {
  return {
    name: aoi.name,
    family: 'NoFamily',
    class: 'AddOnDefined',
    category: 'AddOnDefined',
    resolution: 'Declared',
    description: aoi.description,
    members: aoi.parameters.map((parameter) => ({
      name: parameter.name,
      dataType: parameter.dataType,
      dimension: parameter.dimensions?.[0] ?? 0,
      dimensions: parameter.dimensions ?? [],
      radix: parameter.radix,
      description: parameter.description,
      usage: parameter.usage,
      tagType: parameter.tagType,
      required: parameter.required,
      visible: parameter.visible,
      externalAccess: parameter.externalAccess,
      defaultValue: parameter.defaultValue,
    })),
    provenance: [`AddOnInstructionDefinitions/${aoi.name}/Parameters`],
  };
}

/** Normalize only module type providers, with the eager catalog's merge/conflict rules. */
export function createModuleDataTypeCatalog(sources: readonly L5XModule[]): NormalizedDataType[] {
  const modules = { Module: [...sources] };
  return buildDataTypeCatalog(modules, [], [], [], [], normalizeModules(modules))
    .filter(type => type.provenance?.some(origin => origin.startsWith('Modules/')));
}

/**
 * Build the controller-wide Studio 5000 data type catalog. Explicit schema
 * declarations remain authoritative; AOI parameter lists and decorated values
 * contribute the additional categories that L5X does not emit under DataTypes.
 */
export function buildDataTypeCatalog(
  moduleSources: L5XModules | undefined,
  declaredTypes: NormalizedDataType[],
  tags: NormalizedTag[],
  programs: NormalizedProgram[],
  aois: NormalizedAOI[],
  modules: NormalizedModule[]
): NormalizedDataType[] {
  const catalog = new Map<string, NormalizedDataType>();
  // Many tags can have one type, so the places that use it are collected once.
  const origins = new Map<string, Set<string>>();

  const spellings = new Map<string, string>();

  const addType = (type: NormalizedDataType): void => {
    if (!type.name) return;
    // A tag can write the name of its type in another letter case. Two declared types stay separate.
    const key = nameKey(type.name);
    const name = type.resolution === 'Declared' ? type.name : spellings.get(key) ?? type.name;
    const incoming = name === type.name ? type : { ...type, name };
    const existing = catalog.get(incoming.name);
    if (!existing) {
      if (!spellings.has(key)) spellings.set(key, name);
      catalog.set(incoming.name, incoming);
      return;
    }

    const used = origins.get(incoming.name) ?? new Set(existing.provenance);
    origins.set(incoming.name, used);
    incoming.provenance?.forEach((origin) => used.add(origin));
    if (existing.resolution === 'Declared' || incoming.resolution === 'Unresolved') return;

    const members = [...existing.members];
    let conflict = existing.resolution === 'Conflict';
    for (const member of incoming.members) {
      const matching = members.find((candidate) => candidate.name === member.name);
      if (!matching) {
        members.push(member);
        continue;
      }
      if (
        matching.dataType !== member.dataType ||
        JSON.stringify(matching.dimensions ?? []) !== JSON.stringify(member.dimensions ?? [])
      ) {
        conflict = true;
      }
    }
    catalog.set(incoming.name, {
      ...existing,
      members,
      resolution: conflict ? 'Conflict' : 'Inferred',
    });
  };

  const observeReference = (name: string | undefined, provenance: string): void => {
    if (!name) return;
    const isModuleDefined = name.startsWith('AB:');
    const isString = name === 'STRING';
    addType({
      name,
      ...(isString ? { family: 'StringFamily' } : {}),
      class: isModuleDefined ? 'ModuleDefined' : 'BuiltIn',
      category: isModuleDefined ? 'ModuleDefined' : isString ? 'String' : 'Predefined',
      resolution: 'Unresolved',
      members: [],
      provenance: [provenance],
    });
  };

  const scanDecoratedValue = (
    value: NormalizedDecoratedTagValue,
    provenance: string
  ): void => {
    if (value.kind === 'alarm' || value.kind === 'configuration') return;
    observeReference(value.dataType, provenance);

    if (value.kind === 'structure') {
      if (value.dataType) {
        addType({
          name: value.dataType,
          class: value.dataType.startsWith('AB:') ? 'ModuleDefined' : 'BuiltIn',
          category: value.dataType.startsWith('AB:') ? 'ModuleDefined' : 'Predefined',
          resolution: 'Inferred',
          members: value.members.flatMap(inferMembersFromDecoratedValue),
          provenance: [provenance],
        });
      }
      value.members.forEach((member) => scanDecoratedValue(member, provenance));
      return;
    }

    if (value.kind === 'array') {
      value.elements.forEach((element) =>
        element.structures.forEach((structure) => scanDecoratedValue(structure, provenance))
      );
    }
  };

  const scanTagData = (data: NormalizedTagData[] | undefined, provenance: string): void => {
    data?.forEach((representation) =>
      representation.values.forEach((value) => scanDecoratedValue(value, provenance))
    );
  };

  const scanTag = (tag: NormalizedTag, provenance: string): void => {
    observeReference(tag.dataType, provenance);
    scanTagData(tag.data, provenance);
  };

  declaredTypes.forEach(addType);

  for (const aoi of aois) addType(createAOIDataType(aoi));

  for (const dataType of declaredTypes) {
    dataType.members.forEach((member) =>
      observeReference(member.dataType, `DataTypes/${dataType.name}/Members/${member.name}`)
    );
  }
  for (const tag of tags) scanTag(tag, `Tags/${tag.name}`);
  for (const program of programs) {
    program.parameters.forEach((parameter) =>
      observeReference(parameter.dataType, `Programs/${program.name}/Parameters/${parameter.name}`)
    );
    program.tags.forEach((tag) => scanTag(tag, `Programs/${program.name}/Tags/${tag.name}`));
    program.localTags.forEach((tag) => {
      const provenance = `Programs/${program.name}/LocalTags/${tag.name}`;
      observeReference(tag.dataType, provenance);
      scanTagData(tag.defaultData, provenance);
    });
  }
  for (const aoi of aois) {
    aoi.parameters.forEach((parameter) =>
      observeReference(
        parameter.dataType,
        `AddOnInstructionDefinitions/${aoi.name}/Parameters/${parameter.name}`
      )
    );
    aoi.localTags.forEach((tag) =>
      observeReference(tag.dataType, `AddOnInstructionDefinitions/${aoi.name}/LocalTags/${tag.name}`)
    );
  }
  for (const module of modules) {
    module.connections.forEach((connection) => {
      observeReference(
        connection.inputDataType,
        `Modules/${module.name}/Connections/${connection.name}/InputTag`
      );
      observeReference(
        connection.outputDataType,
        `Modules/${module.name}/Connections/${connection.name}/OutputTag`
      );
    });
  }

  for (const module of ensureArray(moduleSources?.Module)) {
    const moduleName = module['@_Name'];
    for (const data of ensureArray(module.Communications?.ConfigTag?.Data)) {
      scanTagData([normalizeTagData(data)], `Modules/${moduleName}/ConfigTag`);
    }
    for (const connection of ensureArray(module.Communications?.Connections?.Connection)) {
      const connectionPath = `Modules/${moduleName}/Connections/${connection['@_Name']}`;
      observeReference(connection.InputTag?.['@_DataType'], `${connectionPath}/InputTag`);
      observeReference(connection.OutputTag?.['@_DataType'], `${connectionPath}/OutputTag`);
      for (const data of ensureArray(connection.InputTag?.Data)) {
        scanTagData([normalizeTagData(data)], `${connectionPath}/InputTag`);
      }
      for (const data of ensureArray(connection.OutputTag?.Data)) {
        scanTagData([normalizeTagData(data)], `${connectionPath}/OutputTag`);
      }
    }
  }

  return withPredefinedDataTypes([...catalog].map(([name, type]) =>
    origins.has(name) ? { ...type, provenance: [...origins.get(name)!] } : type));
}

function inferMembersFromDecoratedValue(
  value: NormalizedDecoratedTagValue
): NormalizedDataTypeMember[] {
  if (value.kind === 'alarm' || value.kind === 'configuration' || !value.name || !value.dataType) return [];
  if (value.kind === 'array') {
    return [{
      name: value.name,
      dataType: value.dataType,
      dimension: value.dimensions[0] ?? 0,
      dimensions: value.dimensions,
      radix: value.radix,
    }];
  }
  if (value.kind === 'structure') {
    return [{ name: value.name, dataType: value.dataType, dimension: 0, dimensions: [] }];
  }
  return [{
    name: value.name,
    dataType: value.dataType,
    dimension: 0,
    dimensions: [],
    radix: value.radix,
  }];
}
