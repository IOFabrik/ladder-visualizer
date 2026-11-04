import { resolveRLLInstruction } from '../../src/rll';
import type { Instruction } from '../../src/types';

/** The v34 help and SDK corpus jointly verify these controller-scoped shapes. */
export const verifiedRLLContext = { softwareRevision: '34.01', processorType: '1756-L73' };

export function withVerifiedRLLBinding(instruction: Instruction): Instruction {
  return { ...instruction, binding: resolveRLLInstruction(instruction, verifiedRLLContext) };
}
