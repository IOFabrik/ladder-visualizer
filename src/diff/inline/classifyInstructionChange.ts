import type { Instruction } from '../../types';
import { sameLogic, sameName } from '../../names';
import { getInstructionBinding, isContactOrCoil } from '../../rll/instructionPresentation';
import type { InlineDiffState, InlineOperandTextChange, InlineTextChange } from './types';

export interface InstructionChangeClassification {
  state: InlineDiffState;
  instruction?: Instruction;
  oldInstruction?: Instruction;
  newInstruction?: Instruction;
  textChange?: InlineTextChange;
  changedOperandIndex?: number;
  operandTextChanges?: InlineOperandTextChange[];
  labelChange?: InlineTextChange;
  hasStructuralChange: boolean;
  hasTextOnlyChange: boolean;
}

/** Source edits can also remap unchanged arguments (for example a JSR count). */
function bindingMapping(instruction: Instruction): string {
  const binding = getInstructionBinding(instruction);
  return JSON.stringify([
    binding.presentation.symbolType,
    binding.presentation.category,
    binding.operands.map(operand => [
      operand.sourceIndex, operand.operandId, operand.label, operand.role, operand.memberReference,
    ]),
  ]);
}

export function classifyInstructionChange(
  oldInstruction: Instruction,
  newInstruction: Instruction,
): InstructionChangeClassification {
  const sides = { oldInstruction, newInstruction };
  const sameShape = sameName(oldInstruction.mnemonic, newInstruction.mnemonic)
    && oldInstruction.operands.length === newInstruction.operands.length;
  const changes = sameShape ? newInstruction.operands.flatMap<InlineOperandTextChange>((newText, operandIndex) => {
    const oldText = oldInstruction.operands[operandIndex];
    return sameLogic(oldText, newText) ? [] : [{ operandIndex, change: { oldText, newText } }];
  }) : [];
  if (sameShape && !changes.length) {
    return { ...sides, state: 'unchanged', instruction: newInstruction, hasStructuralChange: false, hasTextOnlyChange: false };
  }

  const single = changes.length === 1 ? changes[0] : undefined;
  const contactOrCoil = isContactOrCoil(newInstruction);
  const oldTexts = new Set(changes.map(({ change }) => change.oldText));
  const reordered = !single && changes.some(({ change }) => oldTexts.has(change.newText));
  // Compare bindings only after exact source equality. Catalog enrichment alone
  // must never create a logical edit, but a real edit must preserve both mappings.
  if (!sameShape || !sameName(bindingMapping(oldInstruction), bindingMapping(newInstruction))
    || !single && (contactOrCoil || reordered)) {
    return { ...sides, state: 'replaced', hasStructuralChange: true, hasTextOnlyChange: false };
  }
  return {
    ...sides, state: 'text-modified', instruction: newInstruction, hasStructuralChange: false, hasTextOnlyChange: true,
    ...(contactOrCoil && single?.operandIndex === 0 ? { labelChange: single.change }
      : { operandTextChanges: changes, textChange: single?.change, changedOperandIndex: single?.operandIndex }),
  };
}
