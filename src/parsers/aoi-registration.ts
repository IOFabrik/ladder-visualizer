/** Controller finalization and legacy opt-in AOI registration. */
import type {
  NormalizedController, NormalizedAOI, NormalizedProgram, NormalizedRoutine,
} from '../types/normalized';
import {
  createInstructionRegistry, globalInstructionRegistry,
  registerAOI as registerAOIToRegistry, clearAOIs as clearAOIsFromRegistry,
  getRLLResolutionContext,
  type AOIRegistrationInfo, type InstructionContext, type InstructionRegistry, type RegistrationOptions,
} from '../types/instruction-registry';
import { isBranchGroup, type Instruction, type RungElement } from '../types/instructions';
import { resolveRLLInstruction, type RLLInstructionBinding, type RLLResolutionContext } from '../rll';

function normalizedAOIToRegistrationInfo(aoi: NormalizedAOI): AOIRegistrationInfo {
  return {
    name: aoi.name, description: aoi.description,
    parameters: aoi.parameters.map(parameter => ({
      name: parameter.name, usage: parameter.usage, dataType: parameter.dataType,
      required: parameter.required, visible: parameter.visible,
    })),
  };
}

function registerControllerAOIs(controller: NormalizedController, registry: InstructionRegistry, options: RegistrationOptions): void {
  for (const aoi of controller.aois ?? []) registerAOIToRegistry(registry, normalizedAOIToRegistrationInfo(aoi), options);
}

export interface FinalizedController { controller: NormalizedController; context: InstructionContext }
export type ControllerInstructionOptions = Pick<RLLResolutionContext, 'softwareRevision' | 'processorType'>;

/** Source software version is distinct from the controller firmware revision. */
export function createInstructionContextFromController(
  controller: NormalizedController,
  options?: ControllerInstructionOptions,
): InstructionContext {
  const metadata = controller.vendorMetadata;
  const rll: RLLResolutionContext = {
    softwareRevision: options?.softwareRevision ?? (typeof metadata?.softwareRevision === 'string' ? metadata.softwareRevision : undefined),
    processorType: options?.processorType ?? controller.processorType ?? (typeof metadata?.processorType === 'string' ? metadata.processorType : undefined),
    aois: controller.aois.map(normalizedAOIToRegistrationInfo),
  };
  return { instructionRegistry: createInstructionRegistry(rll), rll };
}

interface TypedDeclaration { name: string; dataType: string; aliasFor?: string }
type RoutineOwner = NormalizedProgram | NormalizedAOI;

/** Only resolve declared names/member paths. Opaque expressions remain unknown. */
function operandTypeLookup(controller: NormalizedController, owner: RoutineOwner): RLLResolutionContext['lookupOperandType'] {
  const own: TypedDeclaration[] = 'tags' in owner
    ? [...owner.tags, ...(owner.localTags ?? []), ...(owner.parameters ?? [])]
    : [...owner.parameters, ...owner.localTags];
  const controllerDeclarations = controller.tags;
  const types = controller.dataTypeCatalog ?? controller.dataTypes;
  const unique = (declarations: readonly TypedDeclaration[], name: string) => {
    const candidates = declarations.filter(declaration => declaration.name === name);
    return candidates.length === 1 ? candidates[0] : undefined;
  };
  return operand => {
    // Indices do not change an element's declared type; their expressions are not checked.
    const path = operand.replace(/\[[^[\]]*\]/g, '');
    if (!/^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*|\.\d+)*$/.test(path)) return undefined;
    const [root, ...members] = path.split('.');
    const localCandidates = own.filter(declaration => declaration.name === root);
    let declaration = localCandidates.length ? unique(own, root) : unique(controllerDeclarations, root);
    const visited = new Set<string>();
    while (declaration?.aliasFor) {
      if (visited.has(declaration.name) || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(declaration.aliasFor)) return undefined;
      visited.add(declaration.name);
      const aliasName = declaration.aliasFor;
      declaration = own.some(candidate => candidate.name === aliasName)
        ? unique(own, aliasName) : unique(controllerDeclarations, aliasName);
    }
    if (!declaration) return undefined;
    let dataType = declaration.dataType;
    for (const member of members) {
      if (/^\d+$/.test(member) && ['SINT', 'INT', 'DINT', 'LINT'].includes(dataType)) {
        dataType = 'BOOL';
        continue;
      }
      const definitions = types.filter(type => type.name === dataType);
      if (definitions.length !== 1) return undefined;
      const candidates = definitions[0].members.filter(candidate => candidate.name === member);
      if (candidates.length !== 1) return undefined;
      dataType = candidates[0].dataType;
    }
    return dataType;
  };
}

/** Bind every representation of each instruction with the selected owner's resolution context. */
export function bindRoutineInstructions(routine: NormalizedRoutine, resolution: RLLResolutionContext): void {
  if (routine.type !== 'RLL') return;
  for (const rung of routine.rungs) {
    const bindings = new Map<string, RLLInstructionBinding>();
    const bind = (instruction: Instruction) => {
      const key = JSON.stringify([instruction.mnemonic, instruction.operands, instruction.sourceSpan]);
      const binding: RLLInstructionBinding = bindings.get(key) ?? resolveRLLInstruction(instruction, resolution);
      bindings.set(key, binding);
      instruction.binding = binding;
      instruction.category = binding.presentation.category;
    };
    const walk = (elements: RungElement[]) => {
      for (const element of elements) {
        if (isBranchGroup(element)) for (const leg of element.branches) walk(leg);
        else bind(element);
      }
    };
    walk(rung.elements);
    for (const instruction of rung.instructions) bind(instruction);
  }
}

export function applyInstructionContextToController(controller: NormalizedController, context: InstructionContext): void {
  const base = getRLLResolutionContext(context);
  for (const owner of [...controller.programs, ...controller.aois]) {
    const resolution = { ...base, lookupOperandType: operandTypeLookup(controller, owner) };
    for (const routine of owner.routines) bindRoutineInstructions(routine, resolution);
  }
}

export function finalizeController(controller: NormalizedController, options?: ControllerInstructionOptions): FinalizedController {
  const context = createInstructionContextFromController(controller, options);
  applyInstructionContextToController(controller, context);
  return { controller, context };
}

/** @deprecated Pass the isolated parse context to renderers instead. */
export function registerAOIsFromController(controller: NormalizedController, options: RegistrationOptions = { overwrite: true }): void {
  registerControllerAOIs(controller, globalInstructionRegistry, options);
}
export function clearAOIs(): number { return clearAOIsFromRegistry(globalInstructionRegistry); }
