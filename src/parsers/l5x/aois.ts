import type { L5XAddOnInstruction, L5XLocalTag, L5XParameter } from './l5x-types';
import { ensureArray, extractText, parseBoolean } from './l5x-types';
import type {
  AOIClass, AOILocalTag, AOIParameter, AOIParameterUsage, NormalizedAOI, NormalizedAOIProperties,
} from '../../types/normalized';
import { parseDate, parseIntegerList, parseOptionalBoolean } from './values';
import { extractDefaultValue, normalizeExternalAccess, normalizeTagComments, normalizeTagData } from './tags';
import { normalizeRoutines } from './routines';
import type { FBDNormalizationContext } from './fbd';
import { createFBDLocalTagOperandScope } from './fbd';

export function normalizeAOIs(
  aois: L5XAddOnInstruction | L5XAddOnInstruction[] | undefined,
  fbdContext: FBDNormalizationContext
): NormalizedAOI[] {
  const aoiArray = ensureArray(aois);
  return aoiArray.map((aoi) => normalizeAOI(aoi, fbdContext));
}

function normalizeAOI(
  aoi: L5XAddOnInstruction,
  fbdContext: FBDNormalizationContext
): NormalizedAOI {
  const aoiFBDContext: FBDNormalizationContext = {
    ...fbdContext,
    blockOperandScopes: [createFBDLocalTagOperandScope(aoi.LocalTags?.LocalTag)],
  };

  return {
    ...normalizeAOIProperties(aoi),
    // Interface definition
    parameters: normalizeAOIParameters(aoi.Parameters?.Parameter),
    localTags: normalizeAOILocalTags(aoi.LocalTags?.LocalTag),

    // Implementation
    routines: normalizeRoutines(aoi.Routines, aoiFBDContext),
  };
}

/** Normalize definition properties without loading interfaces or implementations. */
export function normalizeAOIProperties(aoi: L5XAddOnInstruction): NormalizedAOIProperties {
  const classMap: Record<string, AOIClass> = { Standard: 'Standard', Safety: 'Safety' };
  return {
    // Identification
    name: aoi['@_Name'],
    description: extractText(aoi.Description),
    revision: aoi['@_Revision'],
    revisionExtension: aoi['@_RevisionExtension'],
    vendor: aoi['@_Vendor'] || aoi['@_CreatedBy'],

    // Classification
    class: classMap[aoi['@_Class'] || 'Standard'] || 'Standard',

    // Timestamps
    createdDate: parseDate(aoi['@_CreatedDate']),
    createdBy: aoi['@_CreatedBy'],
    editedDate: parseDate(aoi['@_EditedDate']),
    editedBy: aoi['@_EditedBy'],

    // Documentation
    revisionNote: extractText(aoi.RevisionNote),
    helpText: extractText(aoi.AdditionalHelpText),

    // Execution options
    executePrescan: parseBoolean(aoi['@_ExecutePrescan']),
    executePostscan: parseBoolean(aoi['@_ExecutePostscan']),
    executeEnableInFalse: parseBoolean(aoi['@_ExecuteEnableInFalse']),
  };
}

function normalizeAOIParameters(params: L5XParameter | L5XParameter[] | undefined): AOIParameter[] {
  const paramArray = ensureArray(params);
  return paramArray.map(normalizeAOIParameter);
}

export function normalizeAOIParameter(param: L5XParameter): AOIParameter {
  const usageMap: Record<string, AOIParameterUsage> = {
    Input: 'Input',
    Output: 'Output',
    InOut: 'InOut',
  };

  return {
    name: param['@_Name'],
    tagType: param['@_TagType'] || 'Base',
    dataType: param['@_DataType'],
    usage: usageMap[param['@_Usage']] || 'Input',
    radix: param['@_Radix'],
    dimensions: parseIntegerList(param['@_Dimensions']),
    ...(param['@_Required'] !== undefined ? { required: parseOptionalBoolean(param['@_Required']) } : {}),
    ...(param['@_Visible'] !== undefined ? { visible: parseOptionalBoolean(param['@_Visible']) } : {}),
    ...(param['@_Constant'] !== undefined ? { constant: parseOptionalBoolean(param['@_Constant']) } : {}),
    externalAccess: normalizeExternalAccess(param['@_ExternalAccess']),
    description: extractText(param.Description),
    ...(param.Comments !== undefined ? { comments: normalizeTagComments(param.Comments.Comment) } : {}),
    ...(param.DefaultData !== undefined ? { defaultData: ensureArray(param.DefaultData).map(normalizeTagData) } : {}),
    defaultValue: extractDefaultValue(param.DefaultData),
  };
}

function normalizeAOILocalTags(tags: L5XLocalTag | L5XLocalTag[] | undefined): AOILocalTag[] {
  const tagArray = ensureArray(tags);
  return tagArray.map(normalizeAOILocalTag);
}

export function normalizeAOILocalTag(tag: L5XLocalTag): AOILocalTag {
  return {
    name: tag['@_Name'],
    dataType: tag['@_DataType'],
    radix: tag['@_Radix'],
    externalAccess: normalizeExternalAccess(tag['@_ExternalAccess']),
    description: extractText(tag.Description),
    ...(tag.Comments !== undefined ? { comments: normalizeTagComments(ensureArray(tag.Comments).flatMap((comments) => ensureArray(comments.Comment))) } : {}),
    ...(tag.DefaultData !== undefined ? { defaultData: ensureArray(tag.DefaultData).map(normalizeTagData) } : {}),
    defaultValue: extractDefaultValue(tag.DefaultData),
    ...(tag['@_Dimensions'] !== undefined ? { dimensions: parseIntegerList(tag['@_Dimensions']) } : {}),
  };
}
