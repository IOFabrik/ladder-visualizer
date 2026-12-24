import { resolveRLLInstruction } from './resolve';
import type { RLLInstructionBinding, RLLPresentation, RLLSourceInstruction } from './types';
import { getRLLResolutionContext } from '../types/instruction-registry';
import type { InstructionContext } from '../types';

export type PresentableInstruction = RLLSourceInstruction & { binding?: RLLInstructionBinding };

/** Parsed instructions carry the controller-scoped result; legacy callers resolve here. */
export function getInstructionBinding(
  instruction: PresentableInstruction,
  instructionContext?: InstructionContext,
): RLLInstructionBinding {
  return instruction.binding ?? resolveRLLInstruction(instruction, getRLLResolutionContext(instructionContext));
}

export function getInstructionPresentation(
  instruction: PresentableInstruction,
  instructionContext?: InstructionContext,
): RLLPresentation {
  return getInstructionBinding(instruction, instructionContext).presentation;
}

export function isContactOrCoil(
  instruction: PresentableInstruction,
  instructionContext?: InstructionContext,
): boolean {
  return getInstructionPresentation(instruction, instructionContext).symbolType !== 'box';
}
