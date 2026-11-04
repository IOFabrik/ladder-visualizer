/** Compatibility registry backed by the contextual RLL core. */
import { getApplicableRLLDefinitions, getRLLBuiltInDefinitions, getRLLDefinitionParameterLabels, getRLLAOIDefinition } from '../rll';
import type { RLLAOIDefinition, RLLInstructionDefinition, RLLResolutionContext } from '../rll';

export type InstructionCategory = 'input' | 'output' | 'compare' | 'math' | 'timer' | 'counter' | 'aoi' | 'other';
export type SymbolType = 'contact' | 'coil' | 'box';

/** Explicit caller presentation metadata. It does not establish semantic roles or types. */
export interface InstructionDefinition {
  mnemonic: string;
  category: InstructionCategory;
  displayName: string;
  parameterLabels: string[];
  symbolType: SymbolType;
  description?: string;
}
export interface RegistrationOptions { overwrite?: boolean }

// These specific core objects are deeply frozen at module initialization.
const immutableBuiltIns = new Set<object>(getRLLBuiltInDefinitions());

/** Copy declaration data without freezing callers or copying lookup callbacks. */
function snapshotMetadata<T>(value: T): T {
  if (Array.isArray(value)) return value.map(snapshotMetadata) as T;
  if (value !== null && typeof value === 'object') {
    if (immutableBuiltIns.has(value)) return value;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, snapshotMetadata(item)])) as T;
  }
  return value;
}

function projectDefinition(definitions: readonly RLLInstructionDefinition[]): InstructionDefinition {
  const first = definitions[0];
  const common = (field: 'category' | 'displayName' | 'symbolType') => definitions.every(definition => definition[field] === first[field]);
  return {
    mnemonic: first.mnemonic,
    category: common('category') ? first.category : 'other',
    displayName: common('displayName') ? first.displayName : first.mnemonic,
    parameterLabels: getRLLDefinitionParameterLabels(definitions),
    symbolType: common('symbolType') ? first.symbolType : 'box',
  };
}

function callerDefinition(definition: InstructionDefinition): RLLInstructionDefinition {
  const provenance = [{ kind: 'caller' as const, reference: `InstructionRegistry/${definition.mnemonic}` }];
  return {
    id: `caller:${definition.mnemonic}`,
    mnemonic: definition.mnemonic,
    displayName: definition.displayName,
    category: definition.category,
    symbolType: definition.symbolType,
    provenance,
    signatures: [{
      kind: 'presentation', minimum: 0, maximum: Infinity, provenance,
      operands: definition.parameterLabels.map((label, index) => ({
        id: `argument-${index}`, label, provenance,
      })),
    }],
  };
}

/**
 * Mutable compatibility facade. Built-ins are projected only with applicable
 * source metadata. Empty and context-free registries contain no implicit defaults.
 */
export class InstructionRegistry {
  private definitions = new Map<string, InstructionDefinition>();
  private builtIns = new Map<string, RLLInstructionDefinition[]>();
  private custom = new Map<string, RLLInstructionDefinition[]>();
  private aois = new Map<string, RLLAOIDefinition[]>();
  private readonly resolutionContext?: RLLResolutionContext;

  constructor(resolutionContext?: RLLResolutionContext) {
    resolutionContext = snapshotMetadata(resolutionContext);
    this.resolutionContext = resolutionContext;
    for (const definition of getApplicableRLLDefinitions(resolutionContext)) {
      const variants = this.builtIns.get(definition.mnemonic) ?? [];
      variants.push(definition);
      this.builtIns.set(definition.mnemonic, variants);
      this.definitions.set(definition.mnemonic, projectDefinition(variants));
    }
    for (const definition of resolutionContext?.customDefinitions ?? []) {
      const variants = this.custom.get(definition.mnemonic) ?? [];
      variants.push(definition);
      this.custom.set(definition.mnemonic, variants);
      this.definitions.set(definition.mnemonic, projectDefinition(variants));
      this.builtIns.delete(definition.mnemonic);
    }
    for (const aoi of resolutionContext?.aois ?? []) {
      const variants = this.aois.get(aoi.name) ?? [];
      variants.push({ ...aoi, parameters: aoi.parameters.map(parameter => ({ ...parameter })) });
      this.aois.set(aoi.name, variants);
      this.custom.delete(aoi.name);
      this.builtIns.delete(aoi.name);
      this.definitions.set(aoi.name, projectDefinition(variants.map(getRLLAOIDefinition)));
    }
  }

  register(definition: InstructionDefinition, options: RegistrationOptions = {}): void {
    this.checkDuplicate(definition.mnemonic, options);
    const copy = { ...definition, parameterLabels: [...definition.parameterLabels] };
    this.definitions.set(copy.mnemonic, copy);
    this.custom.set(copy.mnemonic, [callerDefinition(copy)]);
    this.builtIns.delete(copy.mnemonic);
    this.aois.delete(copy.mnemonic);
  }

  registerAll(definitions: InstructionDefinition[], options: RegistrationOptions = {}): void {
    for (const definition of definitions) this.register(definition, options);
  }

  /** Retain the complete exported AOI interface for argument binding. */
  registerAOIDefinition(aoi: RLLAOIDefinition, options: RegistrationOptions = {}): void {
    this.checkDuplicate(aoi.name, options);
    const copy = { ...aoi, parameters: aoi.parameters.map(parameter => ({ ...parameter })) };
    this.aois.set(aoi.name, [copy]);
    this.custom.delete(aoi.name);
    this.builtIns.delete(aoi.name);
    this.definitions.set(aoi.name, { ...projectDefinition([getRLLAOIDefinition(copy)]), description: aoi.description });
  }

  private checkDuplicate(mnemonic: string, options: RegistrationOptions): void {
    if (!options.overwrite && this.definitions.has(mnemonic)) {
      throw new Error(`Instruction '${mnemonic}' is already registered. Use overwrite option to replace.`);
    }
  }

  /** Presentation snapshots are updated through register(..., { overwrite: true }). */
  get(mnemonic: string): InstructionDefinition | undefined {
    const definition = this.definitions.get(mnemonic);
    return definition ? { ...definition, parameterLabels: [...definition.parameterLabels] } : undefined;
  }
  has(mnemonic: string): boolean { return this.definitions.has(mnemonic); }
  getCategory(mnemonic: string): InstructionCategory { return this.get(mnemonic)?.category ?? 'other'; }
  getDisplayName(mnemonic: string): string { return this.get(mnemonic)?.displayName ?? mnemonic; }
  getParameterLabels(mnemonic: string): string[] { return [...(this.get(mnemonic)?.parameterLabels ?? [])]; }
  getSymbolType(mnemonic: string): SymbolType { return this.get(mnemonic)?.symbolType ?? 'box'; }
  getMnemonicsByCategory(category: InstructionCategory): string[] {
    return this.getAllDefinitions().filter(definition => definition.category === category).map(definition => definition.mnemonic);
  }
  getAllMnemonics(): string[] { return [...this.definitions.keys()]; }
  getAllDefinitions(): InstructionDefinition[] { return this.getAllMnemonics().map(mnemonic => this.get(mnemonic)!); }

  remove(mnemonic: string): boolean {
    this.builtIns.delete(mnemonic);
    this.custom.delete(mnemonic);
    this.aois.delete(mnemonic);
    return this.definitions.delete(mnemonic);
  }
  removeByCategory(category: InstructionCategory): number {
    const mnemonics = this.getMnemonicsByCategory(category);
    for (const mnemonic of mnemonics) this.remove(mnemonic);
    return mnemonics.length;
  }
  clear(): void {
    this.definitions.clear(); this.builtIns.clear(); this.custom.clear(); this.aois.clear();
  }
  clone(): InstructionRegistry {
    return new InstructionRegistry(this.getResolutionContext());
  }

  /** Snapshot mutable compatibility declarations for one immutable binding pass. */
  getResolutionContext(): RLLResolutionContext {
    return snapshotMetadata({
      ...this.resolutionContext,
      builtInDefinitions: [...this.builtIns.values()].flat(),
      customDefinitions: [...this.custom.values()].flat(),
      aois: [...this.aois.values()].flat(),
    });
  }
}

export interface InstructionContext {
  readonly instructionRegistry: InstructionRegistry;
  /** Source applicability and optional owner-scoped operand lookup. */
  readonly rll?: RLLResolutionContext;
}

/** Use exactly the selected registry, including an explicitly empty registry. */
export function getRLLResolutionContext(context?: InstructionContext): RLLResolutionContext {
  const registryContext = (context?.instructionRegistry ?? globalInstructionRegistry).getResolutionContext();
  return {
    ...registryContext, ...context?.rll,
    builtInDefinitions: registryContext.builtInDefinitions,
    customDefinitions: registryContext.customDefinitions,
    aois: registryContext.aois,
  };
}

/** @deprecated Context-free built-in lists cannot establish applicability. Use the RLL catalog. */
export const DEFAULT_INSTRUCTIONS: InstructionDefinition[] = [];
export const CONTACT_INSTRUCTIONS: InstructionDefinition[] = [];
export const COIL_INSTRUCTIONS: InstructionDefinition[] = [];
export const COMPARE_INSTRUCTIONS: InstructionDefinition[] = [];
export const MATH_INSTRUCTIONS: InstructionDefinition[] = [];
export const TIMER_INSTRUCTIONS: InstructionDefinition[] = [];
export const COUNTER_INSTRUCTIONS: InstructionDefinition[] = [];
export const OTHER_INSTRUCTIONS: InstructionDefinition[] = [];

export const globalInstructionRegistry = new InstructionRegistry();
export function getInstructionRegistry(): InstructionRegistry { return globalInstructionRegistry; }
export function createInstructionRegistry(context?: RLLResolutionContext): InstructionRegistry {
  return new InstructionRegistry(context);
}
export function createEmptyInstructionRegistry(): InstructionRegistry { return new InstructionRegistry(); }

export type AOIRegistrationInfo = RLLAOIDefinition;
export function registerAOI(registry: InstructionRegistry, aoi: AOIRegistrationInfo, options: RegistrationOptions = {}): void {
  registry.registerAOIDefinition(aoi, options);
}
export function registerAOIs(registry: InstructionRegistry, aois: AOIRegistrationInfo[], options: RegistrationOptions = {}): void {
  for (const aoi of aois) registerAOI(registry, aoi, options);
}
export function registerAOIsGlobally(aois: AOIRegistrationInfo[], options: RegistrationOptions = {}): void {
  registerAOIs(globalInstructionRegistry, aois, options);
}
export function clearAOIs(registry: InstructionRegistry = globalInstructionRegistry): number {
  return registry.removeByCategory('aoi');
}
export function isAOI(mnemonic: string, registry: InstructionRegistry = globalInstructionRegistry): boolean {
  return registry.getCategory(mnemonic) === 'aoi';
}
