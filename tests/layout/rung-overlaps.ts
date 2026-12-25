import { parseDocumentString } from '../../src/parsers';
import type { NormalizedRung } from '../../src/types';
import { COMMENT_LINE_HEIGHT, RAIL_WIDTH, rowStarts, type RowLayout, type RungLayout } from '../../src/layout/rungLayout';

interface Area { name: string; left: number; right: number; top: number; bottom: number }

/** The area of every instruction, branch wire and comment of a rung, in rung coordinates. */
function areas(layout: RungLayout): Area[] {
  const found: Area[] = layout.comment.map(({ state, top, lines }) => ({
    name: `${state} comment`, left: RAIL_WIDTH, right: layout.width - RAIL_WIDTH, top, bottom: top + lines.length * COMMENT_LINE_HEIGHT,
  }));
  const add = (row: RowLayout, x: number, wire: number) => {
    for (const part of row.parts) {
      const left = x + part.x, right = left + part.width;
      if (part.kind === 'instruction') {
        found.push({ name: part.instruction.mnemonic, left, right, top: wire - part.above, bottom: wire + part.below });
        continue;
      }
      const bottom = wire + (part.legs.at(-1)?.wire ?? 0);
      if (part.legs.length > 1) for (const at of [left, right]) found.push({ name: 'connector', left: at, right: at, top: wire, bottom });
      for (const leg of part.legs) {
        const level = wire + leg.wire;
        found.push({ name: 'leg start', left, right: left + 10, top: level, bottom: level });
        found.push({ name: 'leg end', left: left + 10 + leg.width, right, top: level, bottom: level });
        add(leg, left + 10, level);
      }
    }
  };
  const start = rowStarts(layout);
  add(layout.conditions, start.conditions, layout.wire);
  add(layout.operations, start.operations, layout.wire);
  return found;
}

/** Pairs that cover each other, and anything outside the rung. An empty list means a readable rung. */
export function findOverlaps(layout: RungLayout): string[] {
  const all = areas(layout), problems: string[] = [];
  all.forEach((a, index) => {
    if (a.left < RAIL_WIDTH || a.right > layout.width - RAIL_WIDTH || a.top < 0 || a.bottom > layout.height) problems.push(`${a.name} outside the rung`);
    for (const b of all.slice(index + 1)) {
      if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) problems.push(`${a.name} over ${b.name}`);
    }
  });
  return problems;
}

/** Every rung of an export once. A rung can be a resource of its own and part of its routine. */
export const rungsOf = (source: string): NormalizedRung[] => [...new Set((parseDocumentString(source).data?.resources ?? [])
  .flatMap(resource => resource.kind === 'routine' ? resource.data.rungs : resource.kind === 'rung' ? [resource.data] : []))];
