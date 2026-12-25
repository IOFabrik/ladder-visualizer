/** Turns parsed L5X into the normalized controller. */

import { indexByName } from '../../names';
import type { L5XContent, L5XController } from './l5x-types';
import { ensureArray, extractText } from './l5x-types';
import type { NormalizedController, NormalizedControllerProperties } from '../../types/normalized';
import { buildDataTypeCatalog, normalizeDataTypes } from './data-types';
import { normalizeControllerTags } from './tags';
import { normalizePrograms } from './programs';
import { normalizeQuickWatchLists, normalizeTasks, normalizeTrends } from './tasks';
import { normalizeAOIs } from './aois';
import { normalizeModules } from './modules';
import { parseDate } from './values';
import type { FBDNormalizationContext } from './fbd';
import { createFBDTagOperandScope } from './fbd';

/**
 * Convert L5X content to NormalizedController
 */
export function l5xToNormalized(content: L5XContent): NormalizedController {
  const root = content.RSLogix5000Content;
  const controller = root.Controller;
  const aoiSources = ensureArray(
    controller.AddOnInstructionDefinitions?.AddOnInstructionDefinition
  );
  const fbdContext: FBDNormalizationContext = {
    softwareRevision: root['@_SoftwareRevision'],
    processorType: controller['@_ProcessorType'],
    aoiDefinitions: indexByName(aoiSources, (aoi) => aoi['@_Name']),
    blockOperandScopes: [createFBDTagOperandScope(controller.Tags?.Tag)],
  };
  const tags = normalizeControllerTags(controller.Tags?.Tag);
  const programs = normalizePrograms(controller.Programs?.Program, fbdContext);
  const aois = normalizeAOIs(aoiSources, fbdContext);
  const modules = normalizeModules(controller.Modules);
  const dataTypes = normalizeDataTypes(controller.DataTypes);
  const dataTypeCatalog = buildDataTypeCatalog(
    controller.Modules,
    dataTypes,
    tags,
    programs,
    aois,
    modules
  );

  return {
    ...normalizeControllerProperties(root),

    // Core data
    dataTypes,
    dataTypeCatalog,
    tags,
    programs,
    aois,
    modules,
    tasks: normalizeTasks(controller.Tasks),
    trends: normalizeTrends(controller.Trends?.Trend),
    quickWatchLists: normalizeQuickWatchLists(controller.QuickWatchLists?.QuickWatchList),
  };
}

/** Normalize the same controller properties for eager and selected readers. */
export function normalizeControllerProperties(root: L5XContent['RSLogix5000Content']): NormalizedControllerProperties {
  const controller = root.Controller;
  const targetType = root['@_TargetType'];
  return {
    // Core metadata
    name: extractControllerName(root),
    description: extractText(controller.Description),
    serialNumber: controller['@_ProjectSN'],
    commPath: controller['@_CommPath'],
    processorType: controller['@_ProcessorType'],
    createdDate: parseDate(controller['@_ProjectCreationDate']),
    modifiedDate: parseDate(controller['@_LastModifiedDate']),

    // Source information
    vendorMetadata: {
      schemaRevision: root['@_SchemaRevision'],
      softwareRevision: root['@_SoftwareRevision'],
      targetType: targetType,
      targetName: root['@_TargetName'],
      targetClass: root['@_TargetClass'],
      exportDate: root['@_ExportDate'],
      exportOptions: root['@_ExportOptions'],
      processorType: controller['@_ProcessorType'],
      majorRev: controller['@_MajorRev'],
      minorRev: controller['@_MinorRev'],
      sfcExecutionControl: controller['@_SFCExecutionControl'],
      sfcRestartPosition: controller['@_SFCRestartPosition'],
      sfcLastScan: controller['@_SFCLastScan'],
      // Store controller name separately for when target type is Program
      controllerName: controller['@_Name'],
    },
  };
}

/**
 * Extract controller name from L5X content
 */
function extractControllerName(root: {
  '@_TargetName': string;
  Controller: L5XController;
}): string {
  // For Program exports, use the target name as it's more descriptive
  // For Controller exports, use the controller name
  return root.Controller['@_Name'] || root['@_TargetName'];
}
