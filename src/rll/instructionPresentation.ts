import { resolveRLLInstruction } from './resolve';
import type { RLLInstructionBinding, RLLSourceInstruction } from './types';

export type PresentableInstruction = RLLSourceInstruction & { binding?: RLLInstructionBinding };

/** Parsed instructions carry their binding. Others are shown without version-specific details. */
export const getInstructionBinding = (instruction: PresentableInstruction): RLLInstructionBinding =>
  instruction.binding ?? resolveRLLInstruction(instruction);

export const isContactOrCoil = (instruction: PresentableInstruction): boolean =>
  getInstructionBinding(instruction).presentation.symbolType !== 'box';
