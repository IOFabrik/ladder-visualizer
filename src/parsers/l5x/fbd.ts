import { nameKey } from '../../names';
import type {
  L5XAddOnInstruction, L5XFBDAOI, L5XFBDAttachment, L5XFBDBlock, L5XFBDConnector, L5XFBDContent, L5XFBDPositioned,
  L5XFBDReference, L5XFBDRoutineControl, L5XFBDTextBox, L5XFBDWire, L5XLocalTag, L5XSheet, L5XTag, L5XTagData,
} from './l5x-types';
import { ensureArray, extractText, parseBoolean } from './l5x-types';
import type {
  NormalizedArrayTagValue, NormalizedAtomicTagValue, NormalizedFBDAttachment, NormalizedFBDBody,
  NormalizedFBDConnection, NormalizedFBDDiagnostic, NormalizedFBDElement, NormalizedFBDPlaceholder,
  NormalizedFBDPlaceholderReason, NormalizedFBDPort, NormalizedFBDPosition, NormalizedFBDSheet,
  NormalizedStructureTagValue,
} from '../../types/normalized';
import { resolveBuiltInFBDFunctionMetadata } from './fbd-metadata';
import type { FBDMetadataDiagnostic, FBDPortMetadata } from './fbd-metadata';
import { asRecord, ensureUnknownArray, stringValue } from './values';
import { normalizeStructureValue } from './tags';

interface FBDBlockOperandDefinition {
  name: string;
  data: L5XTagData[];
}

/** By `nameKey`. */
type FBDBlockOperandScope = Map<string, FBDBlockOperandDefinition[]>;

export interface FBDNormalizationContext {
  softwareRevision?: string;
  processorType?: string;
  /** By `nameKey`. A name with several definitions has none. */
  aoiDefinitions: ReadonlyMap<string, L5XAddOnInstruction | undefined>;
  blockOperandScopes: FBDBlockOperandScope[];
}

function createFBDBlockOperandScope(
  definitions: FBDBlockOperandDefinition[]
): FBDBlockOperandScope {
  const scope: FBDBlockOperandScope = new Map();
  for (const definition of definitions) {
    const key = nameKey(definition.name);
    const existing = scope.get(key) ?? [];
    existing.push(definition);
    scope.set(key, existing);
  }
  return scope;
}

export function createFBDTagOperandScope(
  tags: L5XTag | L5XTag[] | undefined,
  localTags?: L5XLocalTag | L5XLocalTag[]
): FBDBlockOperandScope {
  return createFBDBlockOperandScope(
    [
      ...ensureArray(tags).map((tag) => ({
        name: tag['@_Name'],
        data: ensureArray(tag.Data),
      })),
      ...ensureArray(localTags).map((tag) => ({
        name: tag['@_Name'],
        data: ensureArray(tag.DefaultData).filter((data): data is L5XTagData => typeof data !== 'string'),
      })),
    ]
  );
}

export function createFBDLocalTagOperandScope(
  tags: L5XLocalTag | L5XLocalTag[] | undefined
): FBDBlockOperandScope {
  return createFBDBlockOperandScope(
    ensureArray(tags).map((tag) => ({
      name: tag['@_Name'],
      data: ensureArray(tag.DefaultData).filter((data): data is L5XTagData => typeof data !== 'string'),
    }))
  );
}

const MAX_UNSIGNED_LONG = BigInt('18446744073709551615');

export function normalizeFBDContent(
  content: L5XFBDContent,
  fbdContext: FBDNormalizationContext
): NormalizedFBDBody {
  const diagnostics: NormalizedFBDDiagnostic[] = [];
  const sheetSize = content['@_SheetSize'];
  const orientation = content['@_SheetOrientation'];

  if (sheetSize === undefined) {
    diagnostics.push({
      code: 'FBD_MISSING_SHEET_SIZE',
      message: 'FBD SheetSize is absent; using the canonical Unspecified display size.',
      severity: 'info',
    });
  }
  if (orientation === undefined) {
    diagnostics.push({
      code: 'FBD_MISSING_SHEET_ORIENTATION',
      message: 'FBD SheetOrientation is absent; using the canonical Landscape orientation.',
      severity: 'info',
    });
  } else if (orientation !== 'Landscape' && orientation !== 'Portrait') {
    diagnostics.push({
      code: 'FBD_INVALID_SHEET_ORIENTATION',
      message: `FBD SheetOrientation ${orientation} is unsupported; using Landscape.`,
      severity: 'info',
    });
  }

  return {
    sheetSize: {
      value: sheetSize ?? 'Unspecified',
      source: sheetSize === undefined ? 'fallback' : 'declared',
    },
    orientation: {
      value: orientation === 'Portrait' ? 'Portrait' : 'Landscape',
      source: orientation === 'Landscape' || orientation === 'Portrait' ? 'declared' : 'fallback',
    },
    sheets: ensureArray(content.Sheet).map((sheet, index) =>
      normalizeFBDSheet(sheet, index, diagnostics, fbdContext)
    ),
    diagnostics,
  };
}

function normalizeFBDSheet(
  sheet: L5XSheet,
  sheetIndex: number,
  diagnostics: NormalizedFBDDiagnostic[],
  fbdContext: FBDNormalizationContext
): NormalizedFBDSheet {
  const declaredNumber = sheet['@_Number'];
  const validNumber = isUnsignedLong(declaredNumber);
  const number = validNumber ? declaredNumber : String(sheetIndex + 1);
  const declaredName = sheet['@_Name'];

  if (declaredNumber === undefined) {
    diagnostics.push({
      code: 'FBD_MISSING_SHEET_NUMBER',
      message: `FBD sheet ${sheetIndex + 1} has no Number; using ${number}.`,
      severity: 'info',
      sheetIndex,
    });
  } else if (!validNumber) {
    diagnostics.push({
      code: 'FBD_INVALID_SHEET_NUMBER',
      message: `FBD sheet ${sheetIndex + 1} has invalid Number ${declaredNumber}; using ${number}.`,
      severity: 'info',
      sheetIndex,
    });
  }
  const elements: NormalizedFBDElement[] = [];
  const pendingConnections: Array<{ kind: 'wire' | 'feedback-wire'; value: L5XFBDWire }> = [];
  const pendingAttachments: L5XFBDAttachment[] = [];

  const appendElement = (element: NormalizedFBDElement) => {
    elements.push(element);
    if (element.kind === 'placeholder') {
      diagnostics.push({
        code: 'FBD_PLACEHOLDER_ELEMENT',
        message: `FBD ${element.sourceKind} was retained as a placeholder (${element.reasonCodes.join(', ')}).`,
        severity: 'warning',
        sheetIndex,
        sourceKind: element.sourceKind,
      });
    }
  };

  for (const [sourceKind, collection] of Object.entries(sheet)) {
    if (sourceKind.startsWith('@_') || sourceKind === 'Description') continue;
    if (sourceKind === 'Wire' || sourceKind === 'FeedbackWire') {
      ensureUnknownArray(collection).forEach((value) =>
        pendingConnections.push({
          kind: sourceKind === 'Wire' ? 'wire' : 'feedback-wire',
          value: asRecord(value) as L5XFBDWire,
        })
      );
      continue;
    }
    if (sourceKind === 'Attachment') {
      ensureUnknownArray(collection).forEach((value) =>
        pendingAttachments.push(asRecord(value) as L5XFBDAttachment)
      );
      continue;
    }

    ensureUnknownArray(collection).forEach((value) => {
      const node = asRecord(value);
      switch (sourceKind) {
        case 'IRef':
          appendElement(normalizeFBDReference(node as L5XFBDReference, 'input', sourceKind));
          break;
        case 'ORef':
          appendElement(normalizeFBDReference(node as L5XFBDReference, 'output', sourceKind));
          break;
        case 'ICon':
          appendElement(normalizeFBDConnector(node as L5XFBDConnector, 'input', sourceKind));
          break;
        case 'OCon':
          appendElement(normalizeFBDConnector(node as L5XFBDConnector, 'output', sourceKind));
          break;
        case 'Block':
          appendElement(
            normalizeFBDBlock(
              node as L5XFBDBlock,
              fbdContext,
              diagnostics,
              sheetIndex
            )
          );
          break;
        case 'AddOnInstruction':
          appendElement(
            normalizeFBDAOI(node as L5XFBDAOI, fbdContext, diagnostics, sheetIndex)
          );
          break;
        case 'GSV':
        case 'SSV':
          appendElement(
            createFBDPlaceholder(
              node,
              sourceKind,
              ['unsupported-semantics'],
              []
            )
          );
          break;
        case 'JSR':
        case 'SBR':
        case 'RET':
          appendElement(normalizeFBDRoutineControl(node as L5XFBDRoutineControl, sourceKind));
          break;
        case 'TextBox':
          appendElement(normalizeFBDTextBox(node as L5XFBDTextBox));
          break;
        case 'Function':
          appendElement(
            normalizeFBDFunction(node, fbdContext, diagnostics, sheetIndex)
          );
          break;
        default:
          appendElement(
            createFBDPlaceholder(
              node,
              sourceKind,
              ['unknown-kind', 'unresolved-metadata'],
              []
            )
          );
      }
    });
  }

  const connections: NormalizedFBDConnection[] = [];
  for (const pending of pendingConnections) {
    const fromId = pending.value['@_FromID'];
    const toId = pending.value['@_ToID'];
    if (!isUnsignedLong(fromId) || !isUnsignedLong(toId)) {
      const reasons: NormalizedFBDPlaceholderReason[] = [];
      if (fromId === undefined || toId === undefined) reasons.push('missing-id');
      if (
        (fromId !== undefined && !isUnsignedLong(fromId)) ||
        (toId !== undefined && !isUnsignedLong(toId))
      )
        reasons.push('invalid-id');
      appendElement(
        createNonPositionedPlaceholder(pending.kind === 'wire' ? 'Wire' : 'FeedbackWire', reasons)
      );
      continue;
    }
    const fromPort = pending.value['@_FromParam'] ?? implicitFBDPort(elements, fromId, 'from');
    const toPort = pending.value['@_ToParam'] ?? implicitFBDPort(elements, toId, 'to');
    connections.push({
      kind: pending.kind,
      from: { elementId: fromId, ...(fromPort !== undefined ? { port: fromPort } : {}) },
      to: { elementId: toId, ...(toPort !== undefined ? { port: toPort } : {}) },
      ...(parseFBDBoolean(pending.value['@_Verified']) !== undefined
        ? { verified: parseFBDBoolean(pending.value['@_Verified']) }
        : {}),
    });
  }

  const attachments: NormalizedFBDAttachment[] = [];
  for (const attachment of pendingAttachments) {
    const fromId = attachment['@_FromID'];
    const toId = attachment['@_ToID'];
    if (!isUnsignedLong(fromId) || !isUnsignedLong(toId)) {
      const reasons: NormalizedFBDPlaceholderReason[] = [];
      if (fromId === undefined || toId === undefined) reasons.push('missing-id');
      if (
        (fromId !== undefined && !isUnsignedLong(fromId)) ||
        (toId !== undefined && !isUnsignedLong(toId))
      )
        reasons.push('invalid-id');
      appendElement(createNonPositionedPlaceholder('Attachment', reasons));
      continue;
    }
    attachments.push({
      fromElementId: fromId,
      toElementId: toId,
      ...(parseFBDBoolean(attachment['@_Verified']) !== undefined
        ? { verified: parseFBDBoolean(attachment['@_Verified']) }
        : {}),
    });
  }

  return {
    number: { value: number, source: validNumber ? 'declared' : 'fallback' },
    name: {
      value: declaredName ?? `Sheet ${sheetIndex + 1}`,
      source: declaredName === undefined ? 'fallback' : 'declared',
    },
    descriptions: ensureArray(sheet.Description)
      .map(extractText)
      .filter((description): description is string => description !== undefined),
    elements,
    connections,
    attachments,
  };
}

function normalizeFBDReference(
  node: L5XFBDReference,
  referenceType: 'input' | 'output',
  sourceKind: 'IRef' | 'ORef'
): NormalizedFBDElement {
  const placeholderPorts = [
    implicitNormalizedFBDPort(referenceType === 'input' ? 'output' : 'input'),
  ];
  const positioned = normalizeFBDPositioned(node, sourceKind, placeholderPorts);
  if ('kind' in positioned) return positioned;
  const hidden = parseFBDBoolean(node['@_HideDesc']);
  return {
    kind: 'reference',
    referenceType,
    ...positioned,
    ...(node['@_Operand'] !== undefined ? { operand: node['@_Operand'] } : {}),
    ...(hidden !== undefined ? { hideDescription: hidden } : {}),
    ports: ['value'],
  };
}

function normalizeFBDConnector(
  node: L5XFBDConnector,
  connectorType: 'input' | 'output',
  sourceKind: 'ICon' | 'OCon'
): NormalizedFBDElement {
  const placeholderPorts = [
    implicitNormalizedFBDPort(connectorType === 'input' ? 'output' : 'input'),
  ];
  const positioned = normalizeFBDPositioned(node, sourceKind, placeholderPorts);
  if ('kind' in positioned) return positioned;
  return {
    kind: 'connector',
    connectorType,
    ...positioned,
    ...(node['@_Name'] !== undefined ? { name: node['@_Name'] } : {}),
    ports: ['value'],
  };
}

function normalizeFBDBlock(
  node: L5XFBDBlock,
  context: FBDNormalizationContext,
  diagnostics: NormalizedFBDDiagnostic[],
  sheetIndex: number
): NormalizedFBDElement {
  const visiblePinsSource = node['@_VisiblePins'];
  const visiblePins = splitTokens(visiblePinsSource);
  const mnemonic = node['@_Type']?.trim();
  const operand = node['@_Operand']?.trim();
  const unresolved = () =>
    createFBDPlaceholder(
      node as L5XFBDBlock & Record<string, unknown>,
      'Block',
      ['unresolved-metadata'],
      []
    );

  if (!mnemonic) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_MISSING_BLOCK_TYPE',
      'FBD Block has no Type attribute.',
      sheetIndex
    );
    return unresolved();
  }
  if (!operand) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_MISSING_BLOCK_OPERAND',
      `FBD ${mnemonic} has no Operand attribute.`,
      sheetIndex
    );
    return unresolved();
  }

  let definition: FBDBlockOperandDefinition | undefined;
  for (const scope of context.blockOperandScopes) {
    const candidates = scope.get(nameKey(operand));
    if (!candidates?.length) continue;
    if (candidates.length > 1) {
      appendFBDBlockDiagnostic(
        diagnostics,
        'FBD_AMBIGUOUS_BLOCK_OPERAND',
        `FBD ${mnemonic} operand ${operand} resolves to multiple definitions in the same scope.`,
        sheetIndex
      );
      return unresolved();
    }
    definition = candidates[0];
    break;
  }
  if (!definition) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_UNRESOLVED_BLOCK_OPERAND',
      `FBD ${mnemonic} operand ${operand} does not resolve in its owning scope.`,
      sheetIndex
    );
    return unresolved();
  }

  const structures = definition.data
    .filter((data) => data['@_Format'] === 'Decorated')
    .flatMap((data) => ensureArray(data.Structure));
  if (!structures.length) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_MISSING_DECORATED_STRUCTURE',
      `FBD ${mnemonic} operand ${operand} has no decorated Structure.`,
      sheetIndex
    );
    return unresolved();
  }
  if (structures.length > 1) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_AMBIGUOUS_DECORATED_STRUCTURE',
      `FBD ${mnemonic} operand ${operand} has multiple decorated Structures.`,
      sheetIndex
    );
    return unresolved();
  }

  const members = normalizeStructureValue(structures[0]).members.filter(
    (
      member
    ): member is NormalizedAtomicTagValue | NormalizedArrayTagValue | NormalizedStructureTagValue =>
      member.kind !== 'alarm'
  );
  const unnamedMembers = members.filter((member) => !member.name);
  if (unnamedMembers.length) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_UNNAMED_STRUCTURE_MEMBER',
      `FBD ${mnemonic} operand ${operand} has an unnamed direct Structure member.`,
      sheetIndex
    );
    return unresolved();
  }
  const memberNames = members.map((member) => member.name!);
  const duplicateMembers = duplicateStrings(memberNames);
  if (duplicateMembers.length) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_DUPLICATE_STRUCTURE_MEMBER',
      `FBD ${mnemonic} operand ${operand} has duplicate direct member ${duplicateMembers[0]}.`,
      sheetIndex
    );
    return unresolved();
  }

  const enableInIndex = memberNames.indexOf('EnableIn');
  const enableOutIndex = memberNames.indexOf('EnableOut');
  if (enableInIndex !== 0 || enableOutIndex <= enableInIndex) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_INVALID_BLOCK_SENTINELS',
      `FBD ${mnemonic} operand ${operand} must start with EnableIn and declare EnableOut after its inputs.`,
      sheetIndex
    );
    return unresolved();
  }
  if (visiblePinsSource === undefined) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_MISSING_VISIBLE_PINS',
      `FBD ${mnemonic} has no VisiblePins attribute.`,
      sheetIndex
    );
    return unresolved();
  }
  const duplicateVisiblePins = duplicateStrings(visiblePins);
  if (duplicateVisiblePins.length) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_DUPLICATE_VISIBLE_PIN',
      `FBD ${mnemonic} selects duplicate visible pin ${duplicateVisiblePins[0]}.`,
      sheetIndex
    );
    return unresolved();
  }
  const knownMemberNames = new Set(memberNames);
  const unknownVisiblePins = visiblePins.filter((pin) => !knownMemberNames.has(pin));
  if (unknownVisiblePins.length) {
    appendFBDBlockDiagnostic(
      diagnostics,
      'FBD_UNKNOWN_VISIBLE_PIN',
      `FBD ${mnemonic} selects unknown Structure member ${unknownVisiblePins[0]}.`,
      sheetIndex
    );
    return unresolved();
  }

  const selectedPins = new Set(visiblePins);
  let inputOrder = 0;
  let outputOrder = 0;
  const ports: NormalizedFBDPort[] = members.flatMap((member, index) => {
    if (!selectedPins.has(member.name!)) return [];
    const input = index < enableOutIndex;
    return [
      {
        id: member.name!,
        label: member.name!,
        ...(member.dataType !== undefined ? { dataType: member.dataType } : {}),
        direction: input ? 'input' : 'output',
        side: input ? 'left' : 'right',
        order: input ? inputOrder++ : outputOrder++,
        visible: true,
      },
    ];
  });
  const arrays = ensureArray(node.Array).map((array) => ({
    ...(array['@_Name'] !== undefined ? { name: array['@_Name'] } : {}),
    ...(array['@_Operand'] !== undefined ? { operand: array['@_Operand'] } : {}),
  }));
  const positioned = normalizeFBDPositioned(node, 'Block', ports);
  if ('kind' in positioned) return positioned;
  const hidden = parseFBDBoolean(node['@_HideDesc']);
  return {
    kind: 'block',
    ...positioned,
    instruction: mnemonic,
    operand: node['@_Operand'],
    visiblePins,
    ports,
    arrays,
    arrayRequirements: [],
    ...(hidden !== undefined ? { hideDescription: hidden } : {}),
    ...(node['@_AutotuneTag'] !== undefined ? { autotuneTag: node['@_AutotuneTag'] } : {}),
  };
}

function appendFBDBlockDiagnostic(
  diagnostics: NormalizedFBDDiagnostic[],
  code: NormalizedFBDDiagnostic['code'],
  message: string,
  sheetIndex: number
): void {
  diagnostics.push({ code, message, severity: 'warning', sheetIndex, sourceKind: 'Block' });
}

function duplicateStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}

function normalizeFBDAOI(
  node: L5XFBDAOI,
  context: FBDNormalizationContext,
  diagnostics: NormalizedFBDDiagnostic[],
  sheetIndex: number
): NormalizedFBDElement {
  const visiblePinsSource = node['@_VisiblePins'];
  const visiblePins = splitTokens(visiblePinsSource);
  const bindings = ensureArray(node.InOutParameter).map((binding) => ({
    ...(binding['@_Name'] !== undefined ? { name: binding['@_Name'] } : {}),
    ...(binding['@_Argument'] !== undefined ? { argument: binding['@_Argument'] } : {}),
  }));
  const name = node['@_Name'] ?? '';
  const definition = context.aoiDefinitions.get(nameKey(name));
  if (!definition) {
    diagnostics.push({
      code: 'FBD_UNKNOWN_AOI',
      message: `No AOI definition is available for ${name || '(unnamed)'}.`,
      severity: 'warning',
      sheetIndex,
      sourceKind: 'AddOnInstruction',
    });
    return {
      ...createFBDPlaceholder(
        node as L5XFBDAOI & Record<string, unknown>,
        'AddOnInstruction',
        ['unresolved-metadata'],
        []
      ),
      bindings,
    };
  }
  const portMetadata: FBDPortMetadata[] = [];
  let inputOrder = 0;
  let outputOrder = 0;
  for (const parameter of ensureArray(definition.Parameters?.Parameter)) {
    if (parameter['@_Usage'] === 'Input') {
      portMetadata.push({
        id: parameter['@_Name'],
        label: parameter['@_Name'],
        direction: 'input',
        side: 'left',
        order: inputOrder++,
        defaultVisible: parseBoolean(parameter['@_Visible']),
      });
    } else if (parameter['@_Usage'] === 'Output') {
      portMetadata.push({
        id: parameter['@_Name'],
        label: parameter['@_Name'],
        direction: 'output',
        side: 'right',
        order: outputOrder++,
        defaultVisible: parseBoolean(parameter['@_Visible']),
      });
    }
  }
  const duplicateIds = duplicatePortIds(portMetadata);
  for (const portId of duplicateIds) {
    diagnostics.push({
      code: 'FBD_DUPLICATE_PORT_ID',
      message: `AOI ${name} declares duplicate wireable parameter ${portId}.`,
      severity: 'warning',
      sheetIndex,
      sourceKind: 'AddOnInstruction',
    });
  }
  const ports = duplicateIds.length
    ? undefined
    : selectFBDPorts(
        portMetadata,
        visiblePins,
        visiblePinsSource !== undefined,
        diagnostics,
        sheetIndex,
        'AddOnInstruction',
        name
      );
  if (!ports) {
    return {
      ...createFBDPlaceholder(
        node as L5XFBDAOI & Record<string, unknown>,
        'AddOnInstruction',
        ['unresolved-metadata'],
        []
      ),
      bindings,
    };
  }
  const positioned = normalizeFBDPositioned(node, 'AddOnInstruction', ports);
  if ('kind' in positioned) return positioned;
  return {
    kind: 'add-on-instruction',
    ...positioned,
    ...(node['@_Name'] !== undefined ? { name: node['@_Name'] } : {}),
    ...(node['@_Operand'] !== undefined ? { operand: node['@_Operand'] } : {}),
    visiblePins,
    ports,
    bindings,
  };
}

function normalizeFBDFunction(
  node: Record<string, unknown>,
  context: FBDNormalizationContext,
  diagnostics: NormalizedFBDDiagnostic[],
  sheetIndex: number
): NormalizedFBDElement {
  const mnemonic = stringValue(node['@_Type']) ?? stringValue(node['@_Name']) ?? '';
  const resolution = resolveBuiltInFBDFunctionMetadata({
    mnemonic,
    softwareRevision: context.softwareRevision,
    processorType: context.processorType,
  });
  appendFBDMetadataDiagnostics(diagnostics, resolution.diagnostics, sheetIndex, 'Function');
  if (!resolution.metadata || resolution.diagnostics.length) {
    return createFBDPlaceholder(
      node,
      'Function',
      ['unsupported-semantics', 'unresolved-metadata'],
      []
    );
  }
  const visiblePinsSource = stringValue(node['@_VisiblePins']);
  const visiblePins = splitTokens(visiblePinsSource);
  const ports = selectFBDPorts(
    resolution.metadata.ports,
    visiblePins,
    node['@_VisiblePins'] !== undefined,
    diagnostics,
    sheetIndex,
    'Function',
    mnemonic
  );
  if (!ports) {
    return createFBDPlaceholder(
      node,
      'Function',
      ['unsupported-semantics', 'unresolved-metadata'],
      []
    );
  }
  const positioned = normalizeFBDPositioned(
    node as L5XFBDPositioned & Record<string, unknown>,
    'Function',
    ports
  );
  if ('kind' in positioned) return positioned;
  return { kind: 'function', instruction: mnemonic, ...positioned, ports };
}

function selectFBDPorts(
  metadata: FBDPortMetadata[],
  visiblePins: string[],
  visiblePinsDeclared: boolean,
  diagnostics: NormalizedFBDDiagnostic[],
  sheetIndex: number,
  sourceKind: string,
  mnemonic: string
): NormalizedFBDPort[] | undefined {
  const selectedIds = visiblePinsDeclared
    ? new Set(visiblePins)
    : new Set(metadata.filter((port) => port.defaultVisible).map((port) => port.id));
  const knownIds = new Set(metadata.map((port) => port.id));
  const unknownIds = [...selectedIds].filter((id) => !knownIds.has(id));
  for (const portId of unknownIds) {
    diagnostics.push({
      code: 'FBD_UNKNOWN_VISIBLE_PIN',
      message: `${sourceKind} ${mnemonic} selects unknown canonical port ${portId}.`,
      severity: 'warning',
      sheetIndex,
      sourceKind,
    });
  }
  if (unknownIds.length) return undefined;
  return metadata
    .filter((port) => selectedIds.has(port.id))
    .map((port) => ({
      id: port.id,
      label: port.label,
      direction: port.direction!,
      side: port.side!,
      order: port.order,
      defaultVisible: port.defaultVisible,
      visible: true,
    }));
}

function duplicatePortIds(ports: FBDPortMetadata[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const port of ports) {
    if (seen.has(port.id)) duplicates.add(port.id);
    seen.add(port.id);
  }
  return [...duplicates];
}

function appendFBDMetadataDiagnostics(
  target: NormalizedFBDDiagnostic[],
  source: FBDMetadataDiagnostic[],
  sheetIndex: number,
  sourceKind: string
) {
  for (const diagnostic of source) {
    target.push({
      code: diagnostic.code,
      message: diagnostic.message,
      severity: 'warning',
      sheetIndex,
      sourceKind,
    });
  }
}

function normalizeFBDRoutineControl(
  node: L5XFBDRoutineControl,
  operation: 'JSR' | 'SBR' | 'RET'
): NormalizedFBDElement {
  const positioned = normalizeFBDPositioned(node, operation, []);
  if ('kind' in positioned) return positioned;
  // Rockwell stores SBR inputs in Ret and RET returns in In because those names
  // describe the element-side connection, not the call parameter direction.
  const inputParameters = splitTokens(
    operation === 'RET' ? undefined : operation === 'SBR' ? node['@_Ret'] : node['@_In']
  );
  const returnParameters = splitTokens(
    operation === 'SBR' ? undefined : operation === 'RET' ? node['@_In'] : node['@_Ret']
  );
  return {
    kind: 'routine-control',
    operation,
    ...positioned,
    ...(node['@_Routine'] !== undefined ? { routine: node['@_Routine'] } : {}),
    inputParameters,
    returnParameters,
  };
}

function normalizeFBDTextBox(node: L5XFBDTextBox): NormalizedFBDElement {
  const positioned = normalizeFBDPositioned(node, 'TextBox', []);
  if ('kind' in positioned) return positioned;
  const text = extractFBDText(node.Text);
  return {
    kind: 'text-box',
    ...positioned,
    ...(node['@_Width'] !== undefined ? { width: node['@_Width'] } : {}),
    ...(text !== undefined ? { text } : {}),
  };
}

function normalizeFBDPositioned(
  node: L5XFBDPositioned,
  sourceKind: string,
  ports: NormalizedFBDPort[]
):
  | { id: string; position: { x: string; y: string }; verified?: boolean }
  | NormalizedFBDPlaceholder {
  const placeholder = createFBDPlaceholder(
    node as L5XFBDPositioned & Record<string, unknown>,
    sourceKind,
    [],
    ports
  );
  if (placeholder.reasonCodes.length) return placeholder;
  const verified = parseFBDBoolean(node['@_Verified']);
  return {
    id: node['@_ID']!,
    position: { x: node['@_X']!, y: node['@_Y']! },
    ...(verified !== undefined ? { verified } : {}),
  };
}

function createFBDPlaceholder(
  node: Record<string, unknown>,
  sourceKind: string,
  initialReasons: NormalizedFBDPlaceholderReason[],
  ports: NormalizedFBDPort[]
): NormalizedFBDPlaceholder {
  const id = stringValue(node['@_ID']);
  const x = stringValue(node['@_X']);
  const y = stringValue(node['@_Y']);
  const reasonCodes = [...initialReasons];
  if (id === undefined) reasonCodes.push('missing-id');
  else if (!isUnsignedLong(id)) reasonCodes.push('invalid-id');
  if (x === undefined || y === undefined) reasonCodes.push('missing-position');
  else if (!isUnsignedLong(x) || !isUnsignedLong(y)) reasonCodes.push('invalid-position');
  const position: NormalizedFBDPosition = {
    ...(x !== undefined ? { x } : {}),
    ...(y !== undefined ? { y } : {}),
  };
  return {
    kind: 'placeholder',
    sourceKind,
    ...(id !== undefined ? { id } : {}),
    ...(Object.keys(position).length ? { position } : {}),
    ports,
    reasonCodes,
  };
}

function createNonPositionedPlaceholder(
  sourceKind: string,
  reasonCodes: NormalizedFBDPlaceholderReason[]
): NormalizedFBDPlaceholder {
  return { kind: 'placeholder', sourceKind, ports: [], reasonCodes };
}

function implicitNormalizedFBDPort(direction: 'input' | 'output'): NormalizedFBDPort {
  return {
    id: 'value',
    label: 'Value',
    direction,
    side: direction === 'input' ? 'left' : 'right',
    order: 0,
    defaultVisible: true,
    visible: true,
  };
}

function implicitFBDPort(
  elements: NormalizedFBDElement[],
  id: string,
  endpoint: 'from' | 'to'
): string | undefined {
  const element = elements.find((candidate) => 'id' in candidate && candidate.id === id);
  if (!element) return undefined;
  if (
    endpoint === 'from' &&
    ((element.kind === 'reference' && element.referenceType === 'input') ||
      (element.kind === 'connector' && element.connectorType === 'input') ||
      (element.kind === 'placeholder' && ['IRef', 'ICon'].includes(element.sourceKind)))
  )
    return 'value';
  if (
    endpoint === 'to' &&
    ((element.kind === 'reference' && element.referenceType === 'output') ||
      (element.kind === 'connector' && element.connectorType === 'output') ||
      (element.kind === 'placeholder' && ['ORef', 'OCon'].includes(element.sourceKind)))
  )
    return 'value';
  return undefined;
}

function extractFBDText(value: L5XFBDTextBox['Text']): string | undefined {
  if (value === undefined || typeof value === 'string') return value;
  if (value['#cdata'] !== undefined) return value['#cdata'];
  if (value['#text'] !== undefined) return value['#text'];
  const direct = ensureArray(value.Value)[0];
  if (direct !== undefined) return direct;
  for (const localized of ensureArray(value.LocalizedText)) {
    if (typeof localized === 'string') return localized;
    if (localized['#cdata'] !== undefined) return localized['#cdata'];
    if (localized['#text'] !== undefined) return localized['#text'];
    const localizedValue = ensureArray(localized.Value)[0];
    if (localizedValue !== undefined) return localizedValue;
  }
  return undefined;
}

function parseFBDBoolean(value: string | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  if (/^(true|yes|1)$/i.test(value)) return true;
  if (/^(false|no|0)$/i.test(value)) return false;
  return undefined;
}

function splitTokens(value: unknown): string[] {
  return typeof value === 'string' ? value.trim().split(/\s+/).filter(Boolean) : [];
}

function isUnsignedLong(value: string | undefined): value is string {
  if (value === undefined || !/^\d+$/.test(value)) return false;
  try {
    return BigInt(value) <= MAX_UNSIGNED_LONG;
  } catch {
    return false;
  }
}
