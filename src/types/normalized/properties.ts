import type { NormalizedAOI, NormalizedController } from './controller';
import type { NormalizedProgram } from './program';

/** Existing controller metadata, without project collections. */
export type NormalizedControllerProperties = Omit<NormalizedController,
  'dataTypes' | 'dataTypeCatalog' | 'tags' | 'programs' | 'aois' | 'modules' | 'tasks' | 'trends' | 'quickWatchLists'>;
/** Existing program definition properties, without declarations or implementation. */
export type NormalizedProgramProperties = Omit<NormalizedProgram, 'tags' | 'localTags' | 'parameters' | 'routines'>;
/** Existing AOI definition properties, without its interface, defaults, or implementation. */
export type NormalizedAOIProperties = Omit<NormalizedAOI, 'parameters' | 'localTags' | 'routines'>;
