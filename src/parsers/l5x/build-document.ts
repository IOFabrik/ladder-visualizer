import type { NormalizedController, NormalizedFBDBody, PlcDocument } from '../../types/normalized';
import {
  type ParseResult,
  createSuccessResult,
  createFailureResult,
} from '../parser-interface';
import {
  createParseError,
  createParseWarning,
  ParseErrorCodes,
  type ParseError,
  type ParseWarning,
} from '../parse-error';
import {
  ensureArray,
  parseLocalTagDimensions,
  type L5XContent,
  type L5XRoutines,
  type L5XLocalTag,
  type L5XParameter,
  type L5XTag,
} from './l5x-types';
import { nameKey, sameName } from '../../names';
import { l5xToNormalized } from './controller';
import { l5xToDocument, L5XDocumentError, L5X_TARGET_TYPES } from './l5x-document';
import type { DecodedXml } from './read-xml';
import { parseSFCRoutineSources } from './l5x-sfc-source';
import { collectDataWarnings, collectExtentWarnings, isIntegerList } from './data-warnings';
import { collectNumericWarnings, fieldOf, PROGRAM_FIELDS, TAG_FIELDS, TASK_FIELDS, TREND_FIELDS, TREND_PEN_FIELDS } from './fields';
import { bindControllerInstructions } from '../bind-instructions';
import {
  checkParseExecution,
  withParseDeadline,
  type ParseOptions,
} from '../resource-guards';

/** Build one logical L5X tree after all of its declarations have been assembled. */
export function buildDocument(decoded: DecodedXml, options?: ParseOptions): ParseResult<PlcDocument> {
  options = withParseDeadline(options);
  const executionError = checkParseExecution(options);
  if (executionError) return createFailureResult([executionError]);
  const { content, sourceElements, encodedData } = decoded;
  const xml = decoded.xml as unknown as L5XContent;
  const validationResult = validateDocumentXml(decoded.xml);
  if (!validationResult.success) return createFailureResult(validationResult.errors ?? []);

  // Transform to normalized model
  try {
    const controller = l5xToNormalized(xml);
    bindControllerInstructions(controller);
    const document = l5xToDocument(xml, controller, encodedData, sourceElements);
    const sourceError = parseSFCRoutineSources(document, content, options);
    if (sourceError) return createFailureResult([sourceError]);
    const coverage = [
      ...collectDeclarationWarnings(xml),
      ...collectTaskWarnings(xml, controller),
      ...collectProgramHierarchyWarnings(xml, controller),
      ...collectUnsupportedEquipmentSequenceWarnings(xml),
      ...collectTrendWarnings(xml),
      ...collectPreservedControllerConfigurationWarnings(xml),
      ...collectFBDNormalizationWarnings(controller),
    ];
    const partial = coverage.length > 0
      || [...controller.programs, ...controller.aois].some(owner =>
        owner.routines.some(routine => routine.rungs.some(rung => rung.diagnostics?.length)))
      || document.fragments.some(({ path, reason }) =>
        reason === 'unmodeled' || reason === 'protected' || isUnnormalizedTagMetadata(path, reason));
    const warnings: ParseWarning[] = [
      ...(document.fragments.length ? [{
        code: 'PRESERVED_L5X_CONTENT',
        message: 'Source representations and vendor-specific content are retained in document fragments.',
      }] : []),
      ...coverage,
    ];
    const completionError = checkParseExecution(options);
    if (completionError) return createFailureResult([completionError]);
    return createSuccessResult(document, {
      status: partial ? 'partial' : 'complete',
      warnings: warnings.length ? warnings : undefined,
    });
  } catch (error) {
    if (error instanceof L5XDocumentError) return createFailureResult([error.issue]);
    return createFailureResult([
      createParseError('Failed to normalize L5X data', {
        code: ParseErrorCodes.INTERNAL_ERROR,
        cause: error,
      }),
    ]);
  }
}

/** Validate a logical document without normalizing its controller or registering symbols. */
export function validateDocumentXml(xml: DecodedXml['xml']): ParseResult<void> {
  const content = xml as unknown as L5XContent;
  const structure = validateL5XStructure(content);
  if (!structure.success) return structure;
  const errors = collectUnsupportedFBDOnlineEditErrors(content);
  return errors.length ? createFailureResult(errors) : createSuccessResult(undefined);
}

/**
 * Validate the basic L5X structure
 */
function validateL5XStructure(xml: L5XContent): ParseResult<void> {
  // Check for root element
  if (!xml.RSLogix5000Content) {
    return createFailureResult([
      createParseError('Missing RSLogix5000Content root element', {
        code: ParseErrorCodes.MISSING_REQUIRED_FIELD,
        location: { path: 'RSLogix5000Content' },
      }),
    ]);
  }

  const root = xml.RSLogix5000Content;

  // Check for required attributes
  if (!root['@_TargetName']) {
    return createFailureResult([
      createParseError('Missing TargetName attribute', {
        code: ParseErrorCodes.MISSING_REQUIRED_FIELD,
        location: { path: 'RSLogix5000Content.@TargetName' },
      }),
    ]);
  }

  if (!root['@_TargetType']) {
    return createFailureResult([
      createParseError('Missing TargetType attribute', {
        code: ParseErrorCodes.MISSING_REQUIRED_FIELD,
        location: { path: 'RSLogix5000Content.@TargetType' },
      }),
    ]);
  }

  // Check for Controller element
  if (!root.Controller) {
    return createFailureResult([
      createParseError('Missing Controller element', {
        code: ParseErrorCodes.MISSING_REQUIRED_FIELD,
        location: { path: 'RSLogix5000Content.Controller' },
      }),
    ]);
  }

  // Validate target type
  const validTargetTypes = L5X_TARGET_TYPES;
  if (!validTargetTypes.includes(root['@_TargetType'])) {
    return createFailureResult([
      createParseError(`Invalid TargetType: ${root['@_TargetType']}. Expected one of: ${validTargetTypes.join(', ')}`, {
        code: ParseErrorCodes.INVALID_FIELD_TYPE,
        location: { path: 'RSLogix5000Content.@TargetType' },
      }),
    ]);
  }

  // Structure is valid
  return createSuccessResult(undefined);
}

/**
 * FBD online edits can encode multiple competing views of one routine. Until
 * the parser can model and select those views explicitly, accept only one
 * untagged body and fail before constructing any normalized controller data.
 */
function collectUnsupportedFBDOnlineEditErrors(xml: L5XContent): ParseError[] {
  const errors: ParseError[] = [];

  function inspectRoutines(
    routines: L5XRoutines | undefined,
    collectionPath: string
  ): void {
    ensureArray(routines?.Routine).forEach((routine, routineIndex) => {
      const bodies = ensureArray(routine.FBDContent);
      if (!bodies.length) return;
      const observedStates = bodies.map((body) => body['@_OnlineEditType'] ?? 'untagged');
      if (bodies.length === 1 && observedStates[0] === 'untagged') return;

      errors.push(
        createParseError(
          `Routine ${routine['@_Name'] ?? '(unnamed)'} contains an unsupported FBD online-edit representation. Expected exactly one untagged static body. Observed states: ${observedStates.join(', ')}.`,
          {
            code: ParseErrorCodes.UNSUPPORTED_FBD_ONLINE_EDIT,
            location: { path: `${collectionPath}/Routine[${routineIndex + 1}]` },
          }
        )
      );
    });
  }

  const controllerPath = '/RSLogix5000Content/Controller[1]';
  ensureArray(xml.RSLogix5000Content.Controller.Programs?.Program).forEach(
    (program, programIndex) => {
      inspectRoutines(
        program.Routines,
        `${controllerPath}/Programs[1]/Program[${programIndex + 1}]/Routines[1]`
      );
    }
  );
  ensureArray(
    xml.RSLogix5000Content.Controller.AddOnInstructionDefinitions?.AddOnInstructionDefinition
  ).forEach((aoi, aoiIndex) => {
    inspectRoutines(
      aoi.Routines,
      `${controllerPath}/AddOnInstructionDefinitions[1]/AddOnInstructionDefinition[${aoiIndex + 1}]/Routines[1]`
    );
  });

  return errors;
}

function collectFBDNormalizationWarnings(controller: NormalizedController): ParseWarning[] {
  const warnings: ParseWarning[] = [];
  const collect = (owner: string, routineName: string, fbd: NormalizedFBDBody | undefined) => {
    if (!fbd) return;
    for (const diagnostic of fbd.diagnostics) {
      if (diagnostic.severity !== 'warning') continue;
      warnings.push(
        createParseWarning(`${owner} routine ${routineName}: ${diagnostic.message}`, {
          code: 'RECOVERED_L5X_FBD_ELEMENT',
        })
      );
    }
  };
  for (const program of controller.programs) {
    for (const routine of program.routines) {
      collect(`Program ${program.name}`, routine.name, routine.fbd);
    }
  }
  for (const aoi of controller.aois) {
    for (const routine of aoi.routines) {
      collect(`AOI ${aoi.name}`, routine.name, routine.fbd);
    }
  }
  return warnings;
}

const ACCOUNTED_CONTROLLER_ATTRIBUTES = new Set([
  'Use',
  'Name',
  'ProcessorType',
  'MajorRev',
  'MinorRev',
  'ProjectCreationDate',
  'LastModifiedDate',
  'SFCExecutionControl',
  'SFCRestartPosition',
  'SFCLastScan',
  'CommPath',
  'ProjectSN',
]);

const PRESERVED_CONTROLLER_FAMILIES = [
  ['RedundancyInfo', 'PRESERVED_L5X_REDUNDANCY_CONFIGURATION', 'redundancy'],
  ['Security', 'PRESERVED_L5X_SECURITY_CONFIGURATION', 'security'],
  ['SafetyInfo', 'PRESERVED_L5X_SAFETY_CONFIGURATION', 'safety'],
  ['CommPorts', 'PRESERVED_L5X_COMM_PORT_CONFIGURATION', 'communication-port'],
  ['CST', 'PRESERVED_L5X_CST_CONFIGURATION', 'coordinated-system-time'],
  ['WallClockTime', 'PRESERVED_L5X_WALL_CLOCK_CONFIGURATION', 'wall-clock'],
  ['DataLogs', 'PRESERVED_L5X_DATA_LOG_CONFIGURATION', 'data-log'],
  [
    'TimeSynchronize',
    'PRESERVED_L5X_TIME_SYNCHRONIZATION_CONFIGURATION',
    'time-synchronization',
  ],
  [
    'InternetProtocol',
    'PRESERVED_L5X_INTERNET_PROTOCOL_CONFIGURATION',
    'Internet Protocol',
  ],
  ['EthernetPorts', 'PRESERVED_L5X_ETHERNET_PORT_CONFIGURATION', 'Ethernet-port'],
  ['EthernetNetwork', 'PRESERVED_L5X_ETHERNET_NETWORK_CONFIGURATION', 'Ethernet-network'],
] as const;

function collectPreservedControllerConfigurationWarnings(xml: L5XContent): ParseWarning[] {
  const warnings: ParseWarning[] = [];
  const controller = xml.RSLogix5000Content.Controller;
  const controllerPath = '/RSLogix5000Content/Controller[1]';
  const preservedAttributes = Object.keys(controller)
    .filter((key) => key.startsWith('@_'))
    .map((key) => key.slice(2))
    .filter((attribute) => !ACCOUNTED_CONTROLLER_ATTRIBUTES.has(attribute));

  if (preservedAttributes.length) {
    warnings.push(createParseWarning(
      `Rockwell controller attributes ${preservedAttributes.join(', ')} are preserved without inventing portable controller semantics.`,
      {
        code: 'PRESERVED_L5X_CONTROLLER_ATTRIBUTES',
        location: { path: controllerPath },
      }
    ));
  }

  const source = controller as unknown as Record<string, unknown>;
  PRESERVED_CONTROLLER_FAMILIES.forEach(([element, code, label]) => {
    if (source[element] === undefined) return;
    warnings.push(createParseWarning(
      `Rockwell ${label} configuration is preserved as a complete document fragment.`,
      { code, location: { path: `${controllerPath}/${element}[1]` } }
    ));
  });
  return warnings;
}

/** Report declared values and sizes of tags, parameters and local tags that the normalized model does not hold. */
function collectDeclarationWarnings(xml: L5XContent): ParseWarning[] {
  const warnings: ParseWarning[] = [];
  const controller = xml.RSLogix5000Content.Controller;
  const controllerPath = '/RSLogix5000Content/Controller[1]';
  const dimensions = (value: string | undefined, valid: (value: string) => boolean, label: string, code: string, path: string) => {
    if (value !== undefined && !valid(value)) warnings.push(createParseWarning(
      `${label} has dimensions that cannot be represented as safe integer extents.`, { code, location: { path: `${path}/@Dimensions` } }));
  };
  const tags = (items: L5XTag | L5XTag[] | undefined, ownerPath: string) => ensureArray(items).forEach((tag, index) =>
    warnings.push(...collectDataWarnings(tag.Data, { label: `Tag ${tag['@_Name']}`, code: 'UNSUPPORTED_L5X_TAG_ENCODING',
      path: `${ownerPath}/Tags[1]/Tag[${index + 1}]/Data` })));

  tags(controller.Tags?.Tag, controllerPath);
  ensureArray(controller.Programs?.Program).forEach((program, programIndex) => {
    const programPath = `${controllerPath}/Programs[1]/Program[${programIndex + 1}]`;
    warnings.push(...collectNumericWarnings('Program', PROGRAM_FIELDS, program, programPath));
    tags(program.Tags?.Tag, programPath);
    ensureArray(program.Parameters?.Parameter).forEach((parameter, index) =>
      warnings.push(...collectDataWarnings(parameter.DefaultData, { label: `Program parameter ${parameter['@_Name']}`,
        code: 'UNSUPPORTED_L5X_PROGRAM_PARAMETER_DATA', path: `${programPath}/Parameters[1]/Parameter[${index + 1}]/DefaultData` })));
    ensureArray(program.LocalTags?.LocalTag).forEach((tag, index) => {
      const label = `Program local tag ${tag['@_Name']}`, path = `${programPath}/LocalTags[1]/LocalTag[${index + 1}]`;
      dimensions(tag['@_Dimensions'], value => parseLocalTagDimensions(value) !== undefined, label,
        'UNSUPPORTED_L5X_PROGRAM_LOCAL_TAG_DIMENSIONS', path);
      warnings.push(...collectDataWarnings(tag.DefaultData, { label, code: 'UNSUPPORTED_L5X_PROGRAM_LOCAL_TAG_DATA', path: `${path}/DefaultData` }));
    });
  });
  ensureArray(controller.AddOnInstructionDefinitions?.AddOnInstructionDefinition).forEach((aoi, aoiIndex) => {
    const aoiPath = `${controllerPath}/AddOnInstructionDefinitions[1]/AddOnInstructionDefinition[${aoiIndex + 1}]`;
    const declaration = (item: L5XParameter | L5XLocalTag, label: string, code: string, path: string) => {
      dimensions(item['@_Dimensions'], isIntegerList, label, code, path);
      const owner = { label, path: `${path}/DefaultData` };
      warnings.push(...collectDataWarnings(item.DefaultData, { ...owner, code: 'UNSUPPORTED_L5X_AOI_DEFAULT_DATA' }),
        ...collectExtentWarnings(item.DefaultData, { ...owner, code: 'UNNORMALIZED_L5X_AOI_DEFAULT_DATA' }));
    };
    ensureArray(aoi.Parameters?.Parameter).forEach((parameter, index) => declaration(parameter, `AOI parameter ${parameter['@_Name'] ?? index + 1}`,
      'UNNORMALIZED_L5X_AOI_PARAMETER_DIMENSIONS', `${aoiPath}/Parameters[1]/Parameter[${index + 1}]`));
    ensureArray(aoi.LocalTags?.LocalTag).forEach((tag, index) => declaration(tag, `AOI local tag ${tag['@_Name'] ?? index + 1}`,
      'UNNORMALIZED_L5X_AOI_LOCAL_TAG_DIMENSIONS', `${aoiPath}/LocalTags[1]/LocalTag[${index + 1}]`));
  });
  return warnings;
}

function collectTrendWarnings(xml: L5XContent): ParseWarning[] {
  return ensureArray(xml.RSLogix5000Content.Controller.Trends?.Trend).flatMap((trend, trendIndex) => {
    const path = `/RSLogix5000Content/Controller[1]/Trends[1]/Trend[${trendIndex + 1}]`;
    return [...collectNumericWarnings('Trend', TREND_FIELDS, trend, path),
      ...ensureArray(trend.Pens?.Pen).flatMap((pen, penIndex) =>
        collectNumericWarnings('Trend pen', TREND_PEN_FIELDS, pen, `${path}/Pens[1]/Pen[${penIndex + 1}]`))];
  });
}

function collectTaskWarnings(
  xml: L5XContent,
  controller: NormalizedController
): ParseWarning[] {
  const warnings: ParseWarning[] = [];
  const rawTasks = ensureArray(xml.RSLogix5000Content.Controller.Tasks?.Task);
  const rawPrograms = ensureArray(xml.RSLogix5000Content.Controller.Programs?.Program);
  const programsByName = new Map(controller.programs.map((program) => [nameKey(program.name), program]));
  const taskNames = new Set(controller.tasks.map((task) => nameKey(task.name)));
  const scheduledByTask = new Map<string, Set<string>>();
  const schedulingTaskByProgram = new Map<string, string>();
  const taskSideContradictions = new Set<string>();

  rawTasks.forEach((task, taskIndex) => {
    const taskName = task['@_Name'];
    const taskPath = `/RSLogix5000Content/Controller[1]/Tasks[1]/Task[${taskIndex + 1}]`;
    warnings.push(...collectNumericWarnings('Task', TASK_FIELDS, task, taskPath));
    const scheduled = ensureArray(task.ScheduledPrograms?.ScheduledProgram);
    const seen = new Set<string>();
    const scheduledNames = new Set<string>();
    scheduledByTask.set(nameKey(taskName), scheduledNames);

    scheduled.forEach((reference, referenceIndex) => {
      const programName = reference['@_Name'];
      const programKey = nameKey(programName);
      const path = `/RSLogix5000Content/Controller[1]/Tasks[1]/Task[${taskIndex + 1}]/ScheduledPrograms[1]/ScheduledProgram[${referenceIndex + 1}]/@Name`;
      if (seen.has(programKey)) {
        warnings.push(createParseWarning(
          `Task ${taskName} schedules program ${programName} more than once.`,
          { code: 'DUPLICATE_TASK_PROGRAM_REFERENCE', location: { path } }
        ));
        return;
      }
      seen.add(programKey);
      scheduledNames.add(programKey);

      const priorTaskName = schedulingTaskByProgram.get(programKey);
      if (priorTaskName !== undefined && !sameName(priorTaskName, taskName)) {
        warnings.push(createParseWarning(
          `Program ${programName} is scheduled by both task ${priorTaskName} and task ${taskName}.`,
          { code: 'DUPLICATE_TASK_PROGRAM_REFERENCE', location: { path } }
        ));
      } else if (priorTaskName === undefined) {
        schedulingTaskByProgram.set(programKey, taskName);
      }

      const program = programsByName.get(programKey);
      if (!program) {
        warnings.push(createParseWarning(
          `Task ${taskName} schedules missing program ${programName}.`,
          { code: 'MISSING_TASK_PROGRAM', location: { path } }
        ));
        return;
      }
      if (program.executingTaskName && !sameName(program.executingTaskName, taskName)) {
        warnings.push(createParseWarning(
          `Task ${taskName} schedules program ${programName}, but the program declares ${program.executingTaskName} as its executing task.`,
          { code: 'CONTRADICTORY_TASK_PROGRAM_RELATIONSHIP', location: { path } }
        ));
        taskSideContradictions.add(programKey);
      }
    });
  });

  if (xml.RSLogix5000Content.Controller.Tasks === undefined) return warnings;

  rawPrograms.forEach((_rawProgram, programIndex) => {
    const program = controller.programs[programIndex];
    if (!program?.executingTaskName) return;
    const path = `/RSLogix5000Content/Controller[1]/Programs[1]/Program[${programIndex + 1}]/@ExecutingTaskName`;
    if (!taskNames.has(nameKey(program.executingTaskName))) {
      warnings.push(createParseWarning(
        `Program ${program.name} declares missing executing task ${program.executingTaskName}.`,
        { code: 'MISSING_EXECUTING_TASK', location: { path } }
      ));
      return;
    }
    if (
      !taskSideContradictions.has(nameKey(program.name)) &&
      !scheduledByTask.get(nameKey(program.executingTaskName))?.has(nameKey(program.name))
    ) {
      warnings.push(createParseWarning(
        `Program ${program.name} declares executing task ${program.executingTaskName}, but that task does not schedule the program.`,
        { code: 'CONTRADICTORY_TASK_PROGRAM_RELATIONSHIP', location: { path } }
      ));
    }
  });

  return warnings;
}

function collectProgramHierarchyWarnings(
  xml: L5XContent,
  controller: NormalizedController
): ParseWarning[] {
  const warnings: ParseWarning[] = [];
  const root = xml.RSLogix5000Content;
  const rawPrograms = ensureArray(root.Controller.Programs?.Program);
  const hasCompleteProgramSet =
    root['@_TargetType'] === 'Controller' && root['@_ContainsContext'] !== 'true';
  const entries = rawPrograms.map((source, index) => ({
    source,
    normalized: controller.programs[index],
    index,
    path: `/RSLogix5000Content/Controller[1]/Programs[1]/Program[${index + 1}]`,
  }));
  const byUid = new Map<string, typeof entries>();

  for (const entry of entries) {
    const uid = entry.source['@_UId'];
    if (uid === undefined) continue;
    const matches = byUid.get(uid) ?? [];
    matches.push(entry);
    byUid.set(uid, matches);
  }

  for (const [uid, matches] of byUid) {
    for (const duplicate of matches.slice(1)) {
      warnings.push(createParseWarning(
        `Program ${duplicate.normalized?.name ?? duplicate.source['@_Name']} duplicates program UId ${uid}.`,
        {
          code: 'DUPLICATE_PROGRAM_UID',
          location: { path: `${duplicate.path}/@UId` },
        }
      ));
    }
  }

  for (const entry of entries) {
    const parentUid = entry.source['@_ParentUId'];
    if (hasCompleteProgramSet && parentUid !== undefined && !byUid.has(parentUid)) {
      warnings.push(createParseWarning(
        `Program ${entry.normalized?.name ?? entry.source['@_Name']} references missing parent UId ${parentUid}.`,
        {
          code: 'MISSING_PROGRAM_PARENT',
          location: { path: `${entry.path}/@ParentUId` },
        }
      ));
    }
  }

  const uniqueByUid = new Map(
    [...byUid].flatMap(([uid, matches]) => matches.length === 1 ? [[uid, matches[0]] as const] : [])
  );
  const state = new Map<number, 'visiting' | 'visited'>();
  const stack: typeof entries = [];
  const reportedCycles = new Set<string>();

  function visit(entry: (typeof entries)[number]): void {
    state.set(entry.index, 'visiting');
    stack.push(entry);
    const parentUid = entry.source['@_ParentUId'];
    const parent = parentUid === undefined ? undefined : uniqueByUid.get(parentUid);
    if (parent) {
      const parentState = state.get(parent.index);
      if (parentState === undefined) {
        visit(parent);
      } else if (parentState === 'visiting') {
        const cycleStart = stack.findIndex((candidate) => candidate.index === parent.index);
        const cycle = stack.slice(cycleStart);
        const cycleKey = cycle.map((candidate) => candidate.index).sort((a, b) => a - b).join(',');
        if (!reportedCycles.has(cycleKey)) {
          reportedCycles.add(cycleKey);
          const canonical = [...cycle].sort((a, b) => a.index - b.index)[0];
          warnings.push(createParseWarning(
            `Program hierarchy contains a cycle involving ${cycle.map((candidate) => candidate.normalized?.name ?? candidate.source['@_Name']).join(', ')}.`,
            {
              code: 'CYCLIC_PROGRAM_HIERARCHY',
              location: { path: `${canonical.path}/@ParentUId` },
            }
          ));
        }
      }
    }
    stack.pop();
    state.set(entry.index, 'visited');
  }

  for (const entry of uniqueByUid.values()) {
    if (state.get(entry.index) === undefined) visit(entry);
  }

  for (const entry of entries) {
    const parentUid = entry.source['@_ParentUId'];
    if (parentUid === undefined) continue;
    const parents = byUid.get(parentUid);
    if (parents?.length === 1 && parents[0].normalized?.useAsFolder === false) {
      warnings.push(createParseWarning(
        `Program ${entry.normalized?.name ?? entry.source['@_Name']} declares ${parents[0].normalized.name} as its parent, but that program has UseAsFolder=false.`,
        {
          code: 'CONTRADICTORY_PROGRAM_HIERARCHY',
          location: { path: `${entry.path}/@ParentUId` },
        }
      ));
    }
  }

  return warnings;
}

function collectUnsupportedEquipmentSequenceWarnings(xml: L5XContent): ParseWarning[] {
  const warnings: ParseWarning[] = [];

  function containsPhaseCommand(value: unknown): boolean {
    if (typeof value === 'string') return /\bPCMD\s*\(/i.test(value);
    if (Array.isArray(value)) return value.some(containsPhaseCommand);
    if (typeof value !== 'object' || value === null) return false;
    return Object.values(value).some(containsPhaseCommand);
  }

  ensureArray(xml.RSLogix5000Content.Controller.Programs?.Program).forEach(
    (program, programIndex) => {
      ensureArray(program.Routines?.Routine).forEach((routine, routineIndex) => {
        ensureArray(routine.SFCContent).forEach((content, contentIndex) => {
          if (!containsPhaseCommand(content)) return;
          warnings.push(createParseWarning(
            `Routine ${routine['@_Name']} contains SFC-based PCMD equipment sequencing. The source was preserved without inventing a canonical equipment-sequence entity.`,
            {
              code: 'UNSUPPORTED_L5X_EQUIPMENT_SEQUENCE',
              location: {
                path: `/RSLogix5000Content/Controller[1]/Programs[1]/Program[${programIndex + 1}]/Routines[1]/Routine[${routineIndex + 1}]/SFCContent[${contentIndex + 1}]`,
              },
            }
          ));
        });
      });
    }
  );

  return warnings;
}

function isUnnormalizedTagMetadata(path: string, reason: string): boolean {
  if (reason !== 'source-representation') return false;
  const attribute = path.match(/\/Tag\[\d+\]\/@([^/]+)$/)?.[1];
  return attribute !== undefined && fieldOf(TAG_FIELDS, attribute) === undefined;
}
