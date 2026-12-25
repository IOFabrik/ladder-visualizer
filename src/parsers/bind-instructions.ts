/** Attach the resolved meaning of every ladder instruction to the parsed controller. */
import type {
  NormalizedController, NormalizedAOI, NormalizedDataType, NormalizedProgram, NormalizedRoutine,
} from '../types/normalized';
import { isBranchGroup, type Instruction, type RungElement } from '../types/instructions';
import { resolveRLLInstruction, type RLLInstructionBinding, type RLLResolutionContext } from '../rll';

/** Source software version is distinct from the controller firmware revision. */
function resolutionContext(controller: NormalizedController): RLLResolutionContext {
  const metadata = controller.vendorMetadata;
  return {
    softwareRevision: typeof metadata?.softwareRevision === 'string' ? metadata.softwareRevision : undefined,
    processorType: controller.processorType ?? (typeof metadata?.processorType === 'string' ? metadata.processorType : undefined),
    aois: controller.aois,
  };
}

interface TypedDeclaration { name: string; dataType: string; aliasFor?: string }
type RoutineOwner = NormalizedProgram | NormalizedAOI;

/** Each name with its only item. A name that occurs more than once has no item. */
function indexByName<T extends { name: string }>(items: readonly T[]): ReadonlyMap<string, T | undefined> {
  const index = new Map<string, T | undefined>();
  for (const item of items) index.set(item.name, index.has(item.name) ? undefined : item);
  return index;
}

/** Only resolve declared names/member paths. Opaque expressions remain unknown. */
function operandTypeLookup(
  controllerTags: ReadonlyMap<string, TypedDeclaration | undefined>,
  types: ReadonlyMap<string, NormalizedDataType | undefined>,
  owner: RoutineOwner,
): RLLResolutionContext['lookupOperandType'] {
  const own = indexByName<TypedDeclaration>('tags' in owner
    ? [...owner.tags, ...(owner.localTags ?? []), ...(owner.parameters ?? [])]
    : [...owner.parameters, ...owner.localTags]);
  const find = (name: string) => (own.has(name) ? own : controllerTags).get(name);
  return operand => {
    // Indices do not change an element's declared type; their expressions are not checked.
    const path = operand.replace(/\[[^[\]]*\]/g, '');
    if (!/^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*|\.\d+)*$/.test(path)) return undefined;
    const [root, ...members] = path.split('.');
    let declaration = find(root);
    const visited = new Set<string>();
    while (declaration?.aliasFor) {
      if (visited.has(declaration.name) || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(declaration.aliasFor)) return undefined;
      visited.add(declaration.name);
      declaration = find(declaration.aliasFor);
    }
    if (!declaration) return undefined;
    let dataType = declaration.dataType;
    for (const member of members) {
      if (/^\d+$/.test(member) && ['SINT', 'INT', 'DINT', 'LINT'].includes(dataType)) {
        dataType = 'BOOL';
        continue;
      }
      const candidates = types.get(dataType)?.members.filter(candidate => candidate.name === member);
      if (candidates?.length !== 1) return undefined;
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

export function bindControllerInstructions(controller: NormalizedController): void {
  const base = resolutionContext(controller);
  const tags = indexByName(controller.tags), types = indexByName(controller.dataTypeCatalog ?? controller.dataTypes);
  for (const owner of [...controller.programs, ...controller.aois]) {
    const resolution = { ...base, lookupOperandType: operandTypeLookup(tags, types, owner) };
    for (const routine of owner.routines) bindRoutineInstructions(routine, resolution);
  }
}
