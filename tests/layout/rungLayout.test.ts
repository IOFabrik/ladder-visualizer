import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildInlineDiffModel } from '../../src/diff';
import { buildRungModel, layoutRung } from '../../src/layout';
import { rowStarts, type BranchLayout, type InstructionLayout, type RungLayout } from '../../src/layout/rungLayout';
import { textWidth, wrapText } from '../../src/layout/text';
import { parseDocumentString } from '../../src/parsers';
import type { NormalizedRung } from '../../src/types';
import { boundRung } from '../bound-rung';
import { verifiedRLLContext } from '../fixtures/rllContext';
import { findOverlaps } from './rung-overlaps';

const rung = (raw: string, comment?: string): NormalizedRung => ({ ...boundRung(raw, verifiedRLLContext), comment });
const plain = (raw: string, width?: number, comment?: string) => layoutRung(buildRungModel(rung(raw, comment)), width);
const compared = (before: string, after: string, width?: number) =>
  layoutRung(buildInlineDiffModel({ oldRung: rung(before), newRung: rung(after) }), width);
const parts = ({ conditions, operations }: RungLayout) => [...conditions.parts, ...operations.parts];
const names = (row: RungLayout['conditions']) => row.parts.map(part => part.kind === 'branch' ? 'branch' : part.instruction.mnemonic);
const only = (layout: RungLayout) => parts(layout)[0] as InstructionLayout;
const branch = (layout: RungLayout) => parts(layout)[0] as BranchLayout;

describe('rung layout', () => {
  it('gives a plain rung and an unchanged compared rung the same layout', () => {
    const raw = 'XIC(Start)[XIO(Guard),TON(Delay,?,?) OTE(Horn),]MOV(Source,Dest);';
    const { model: _plain, ...left } = plain(raw, 900);
    const { model: _compared, ...right } = compared(raw, raw, 900);
    expect(left).toEqual(right);
  });

  it('keeps execution order and puts only the final operations at the right rail', () => {
    const place = (raw: string) => {
      const layout = plain(raw, 1200);
      return [names(layout.conditions), names(layout.operations)];
    };
    expect(place('XIC(A)MOV(S,D)XIC(B)OTE(C);')).toEqual([['XIC', 'MOV', 'XIC'], ['OTE']]);
    expect(place('XIC(A)[OTE(C),OTE(D)]XIC(B)MOV(S,D)OTE(E);')).toEqual([['XIC', 'branch', 'XIC'], ['MOV', 'OTE']]);
    expect(place('XIC(A)MOV(S,D)[OTE(C),OTE(D)];')).toEqual([['XIC'], ['MOV', 'branch']]);
    expect(place('MOV(S,D)XIC(B);')).toEqual([['MOV', 'XIC'], []]);
    const layout = plain('XIC(A)OTE(C);', 1200);
    expect(rowStarts(layout).operations + layout.operations.width).toBe(1200 - 4 - 15);
  });

  it('spaces branch legs by their own height', () => {
    expect(branch(plain('[XIC(A),XIC(B)];')).legs.map(leg => leg.wire)).toEqual([0, 43]);
    expect(branch(plain('[XIC(A),];')).legs.map(leg => leg.wire)).toEqual([0, 43]);
    const mixed = branch(plain('[XIC(A),ADD(One,Two,Sum),XIC(B)];'));
    const [, box] = mixed.legs;
    expect(mixed.legs.map(leg => leg.wire)).toEqual([0, 10 + 5 + box.above, 10 + 5 + box.above + box.below + 5 + 28]);
    expect(mixed).toMatchObject({ above: 28, below: mixed.legs[2].wire + 10, width: box.width + 20 });
  });

  it('makes room for both texts of a changed label without moving the wire', () => {
    const layout = compared('XIC(ShortStart)OTE(Run);', 'XIC(VeryLongUpdatedMotorStartPermissive)OTE(Run);');
    expect(only(layout)).toMatchObject({ state: 'text-modified', above: 40, below: 10, width: 35 * 7 + 20 });
    expect(only(compared('XIC(VeryLongPreviousPermissive);', 'XIC(A);')).width).toBe(26 * 7 + 20);
  });

  it('gives a changed box row two lines and room for the longer text', () => {
    const before = only(plain('MOV(A,Dest);')), after = only(compared('MOV(AnExtremelyLongPreviousSourceArgument,Dest);', 'MOV(A,Dest);'));
    expect(after.box!.height).toBe(before.box!.height + 14);
    expect(after.above).toBe(after.box!.height / 2);
    expect(after.width).toBeGreaterThan(before.width);
    expect(after.box!.rows[1].top - after.box!.rows[0].top).toBe(30);
  });

  it('puts a replaced instruction in front of its replacement', () => {
    const layout = compared('[XIC(Start),XIC(Seal)];', '[XIO(Start),XIC(Seal)];');
    const [leg, other] = branch(layout).legs;
    expect(leg.parts.map(part => [part.state, (part as InstructionLayout).instruction.mnemonic]))
      .toEqual([['removed', 'XIC'], ['added', 'XIO']]);
    expect(branch(layout).width).toBe(leg.width + 20);
    expect(leg.width).toBeGreaterThan(other.width);
  });

  it('keeps an added empty leg', () => {
    expect(branch(compared('[XIC(A),];', '[XIC(A),,];')).legs.map(leg => [leg.state, leg.parts.length, leg.wire]))
      .toEqual([['unchanged', 1, 0], ['unchanged', 0, 43], ['added', 0, 86]]);
  });

  it('wraps a comment to the width of its rung and puts it above the instructions', () => {
    const comment = 'Check the guard before the drive starts. '.repeat(12);
    const narrow = plain('XIC(A);', 400, comment), wide = plain('XIC(A);', 1200, comment);
    expect(narrow.comment[0].lines.length).toBeGreaterThan(wide.comment[0].lines.length);
    expect(narrow.comment[0].lines.join('')).toBe(comment);
    expect(narrow.height - wide.height).toBe((narrow.comment[0].lines.length - wide.comment[0].lines.length) * 16);
    expect(narrow.wire).toBe(narrow.comment[0].lines.length * 16 + 8 + 43);
  });

  it('stacks the old comment above the new comment', () => {
    const model = buildInlineDiffModel({ oldRung: rung('XIC(A);', 'Old\nnote'), newRung: rung('XIC(A);', 'New note') });
    expect(layoutRung(model, 800).comment).toEqual([
      { state: 'removed', top: 0, lines: ['Old', 'note'] }, { state: 'added', top: 32, lines: ['New note'] },
    ]);
  });

  it('estimates wide characters as wide, and never splits one', () => {
    expect(textWidth('ab')).toBe(14);
    expect(textWidth('電源')).toBe(24);
    expect(wrapText('電源🚦確認', 24)).toEqual(['電源', '🚦確', '認']);
    expect(wrapText('one two\r\n\rthree', 28)).toEqual(['one ', 'two', '', 'thre', 'e']);
    expect(wrapText('', 28)).toEqual([]);
  });

  it('keeps everything apart in every fixture rung, plain and compared', () => {
    const root = join(__dirname, '../fixtures');
    let count = 0;
    for (const file of globSync('**/*.L5X', { cwd: root })) {
      const { data } = parseDocumentString(readFileSync(join(root, file), 'utf8'));
      const controller = data?.controller;
      const routines = [...controller?.programs ?? [], ...controller?.aois ?? []].flatMap(owner => owner.routines);
      const rungs = routines.flatMap(routine => routine.rungs);
      rungs.forEach((newRung, index) => {
        for (const model of [buildRungModel(newRung), buildInlineDiffModel({ oldRung: rungs[index - 1], newRung })])
          for (const width of [0, 1000]) expect(findOverlaps(layoutRung(model, width)), `${file} rung ${index}`).toEqual([]);
        count += 1;
      });
    }
    expect(count).toBeGreaterThan(100);
  });
});
