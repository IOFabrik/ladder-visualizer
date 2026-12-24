import type { L5XLocalTag, L5XParameter, L5XProgram } from './l5x-types';
import { ensureArray, extractText, parseLocalTagDimensions } from './l5x-types';
import type {
  NormalizedProgram, NormalizedProgramLocalTag, NormalizedProgramParameter, NormalizedProgramProperties,
  NormalizedTagType, ProgramParameterUsage,
} from '../../types/normalized';
import { parseIntegerList, parseOptionalBoolean, parseOptionalSafeInteger } from './values';
import {
  extractDefaultValue, normalizeOptionalExternalAccess, normalizeProgramTags, normalizeTagComments, normalizeTagData,
} from './tags';
import { normalizeRoutines } from './routines';
import type { FBDNormalizationContext } from './fbd';
import { createFBDTagOperandScope } from './fbd';

export function normalizePrograms(
  programs: L5XProgram | L5XProgram[] | undefined,
  fbdContext: FBDNormalizationContext
): NormalizedProgram[] {
  const programArray = ensureArray(programs);
  return programArray.map(program => normalizeProgram(program, fbdContext));
}

function normalizeProgram(
  program: L5XProgram,
  fbdContext: FBDNormalizationContext
): NormalizedProgram {
  const programName = program['@_Name'] ?? '';
  const programFBDContext: FBDNormalizationContext = {
    ...fbdContext,
    blockOperandScopes: [
      createFBDTagOperandScope(program.Tags?.Tag, program.LocalTags?.LocalTag),
      ...fbdContext.blockOperandScopes,
    ],
  };

  return {
    ...normalizeProgramProperties(program),
    tags: normalizeProgramTags(program.Tags?.Tag, programName),
    localTags: normalizeProgramLocalTags(program.LocalTags?.LocalTag, programName),
    routines: normalizeRoutines(program.Routines, programFBDContext),
    parameters: normalizeProgramParameters(program.Parameters?.Parameter, programName),
  };
}

/** Normalize definition properties without loading declarations or routines. */
export function normalizeProgramProperties(program: L5XProgram): NormalizedProgramProperties {
  return {
    name: program['@_Name'] ?? '',
    uid: program['@_UId'],
    parentUid: program['@_ParentUId'],
    useAsFolder: parseOptionalBoolean(program['@_UseAsFolder']),
    programType: program['@_Type'],
    description: extractText(program.Description),
    mainRoutineName: program['@_MainRoutineName'],
    preStateRoutineName: program['@_PreStateRoutineName'],
    faultRoutineName: program['@_FaultRoutineName'],
    executingTaskName: program['@_ExecutingTaskName'],
    testEdits: parseOptionalBoolean(program['@_TestEdits']),
    verified: parseOptionalBoolean(program['@_Verified']),
    editsExist: parseOptionalBoolean(program['@_EditsExist']),
    disabled: parseOptionalBoolean(program['@_Disabled']),
    initialStepIndex: parseOptionalSafeInteger(program['@_InitialStepIndex']),
    initialState: program['@_InitialState'],
    completeStateIfNotImplemented: program['@_CompleteStateIfNotImpl'],
    lossOfCommunicationCommand: program['@_LossOfCommCmd'],
    externalRequestAction: program['@_ExternalRequestAction'],
    equipmentId: parseOptionalSafeInteger(program['@_EquipmentId']),
    recipePhaseNames: program['@_RecipePhaseNames'],
    lastScanTime: parseOptionalSafeInteger(program['@_LastScanTime']),
    maxScanTime: parseOptionalSafeInteger(program['@_MaxScanTime']),
    synchronizeRedundancyDataAfterExecution: parseOptionalBoolean(
      program['@_SynchronizeRedundancyDataAfterExecution']
    ),
  };
}

export function normalizeProgramLocalTags(
  tags: L5XLocalTag | L5XLocalTag[] | undefined,
  programName: string
): NormalizedProgramLocalTag[] {
  return ensureArray(tags).map((tag) => ({
    name: tag['@_Name'],
    dataType: tag['@_DataType'],
    scope: 'Program',
    programName,
    ...(tag['@_UId'] !== undefined ? { uid: tag['@_UId'] } : {}),
    ...(tag['@_ParentUId'] !== undefined ? { parentUid: tag['@_ParentUId'] } : {}),
    ...(tag['@_DataTypeUId'] !== undefined ? { dataTypeUid: tag['@_DataTypeUId'] } : {}),
    ...(parseLocalTagDimensions(tag['@_Dimensions']) !== undefined
      ? { dimensions: parseLocalTagDimensions(tag['@_Dimensions']) }
      : {}),
    ...(tag['@_Radix'] !== undefined ? { radix: tag['@_Radix'] } : {}),
    ...(tag['@_ExternalAccess'] !== undefined
      ? { externalAccess: normalizeOptionalExternalAccess(tag['@_ExternalAccess']) }
      : {}),
    ...(tag['@_Verified'] !== undefined
      ? { verified: parseOptionalBoolean(tag['@_Verified']) }
      : {}),
    ...(extractText(tag.Description) !== undefined
      ? { description: extractText(tag.Description) }
      : {}),
    comments: normalizeTagComments(
      ensureArray(tag.Comments).flatMap((container) => ensureArray(container.Comment))
    ),
    ...(tag.DefaultData !== undefined
      ? { defaultData: ensureArray(tag.DefaultData).map(normalizeTagData) }
      : {}),
    ...(extractDefaultValue(tag.DefaultData) !== undefined
      ? { defaultValue: extractDefaultValue(tag.DefaultData) }
      : {}),
  }));
}

export function normalizeProgramParameters(
  parameters: L5XParameter | L5XParameter[] | undefined,
  programName: string
): NormalizedProgramParameter[] {
  return ensureArray(parameters).map((parameter) => ({
    name: parameter['@_Name'],
    dataType: parameter['@_DataType'],
    usage: parameter['@_Usage'] as ProgramParameterUsage,
    scope: 'Program',
    programName,
    ...(parameter['@_TagType'] !== undefined
      ? { tagType: parameter['@_TagType'] as NormalizedTagType }
      : {}),
    ...(parameter['@_UId'] !== undefined ? { uid: parameter['@_UId'] } : {}),
    ...(parameter['@_ParentUId'] !== undefined ? { parentUid: parameter['@_ParentUId'] } : {}),
    ...(parameter['@_DataTypeUId'] !== undefined
      ? { dataTypeUid: parameter['@_DataTypeUId'] }
      : {}),
    ...(parameter['@_Dimensions'] !== undefined
      ? { dimensions: parseIntegerList(parameter['@_Dimensions']) }
      : {}),
    ...(parameter['@_Radix'] !== undefined ? { radix: parameter['@_Radix'] } : {}),
    ...(parameter['@_Required'] !== undefined
      ? { required: parseOptionalBoolean(parameter['@_Required']) }
      : {}),
    ...(parameter['@_Visible'] !== undefined
      ? { visible: parseOptionalBoolean(parameter['@_Visible']) }
      : {}),
    ...(parameter['@_Constant'] !== undefined
      ? { constant: parseOptionalBoolean(parameter['@_Constant']) }
      : {}),
    ...(parameter['@_ExternalAccess'] !== undefined
      ? { externalAccess: normalizeOptionalExternalAccess(parameter['@_ExternalAccess']) }
      : {}),
    ...(parameter['@_Verified'] !== undefined
      ? { verified: parseOptionalBoolean(parameter['@_Verified']) }
      : {}),
    ...(extractText(parameter.Description) !== undefined
      ? { description: extractText(parameter.Description) }
      : {}),
    comments: normalizeTagComments(parameter.Comments?.Comment),
    ...(parameter.DefaultData !== undefined
      ? { defaultData: normalizeTagData(ensureArray(parameter.DefaultData)[0]) }
      : {}),
  }));
}
