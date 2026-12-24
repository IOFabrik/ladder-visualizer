import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { buildInlineDiffModel, buildRungModel, InlineDiffRung, parseDocumentString, VirtualizedLadderDiagram } from '../../src';
import type { NormalizedRung } from '../../src';
import '../../src/styles/index.css';

const root = createRoot(document.getElementById('root')!);

/** Text and boxes that cover each other or leave their rung, as the browser draws them. */
function findOverlaps(rung: SVGSVGElement): string[] {
  const problems: string[] = [], outer = rung.getBoundingClientRect();
  const shapes = [...rung.querySelectorAll<SVGGraphicsElement>('text, .box-instruction > rect')]
    .filter(shape => !shape.closest('[data-rll-diagnostic]') && shape.textContent?.trim() !== '' || shape.tagName === 'rect')
    .map(shape => ({ shape, box: shape.closest('.box-instruction'), area: shape.getBoundingClientRect(), name: shape.textContent || 'box' }));
  const covers = (a: DOMRect, b: DOMRect, slack: number) =>
    a.left < b.right - slack && b.left < a.right - slack && a.top < b.bottom - slack && b.top < a.bottom - slack;
  shapes.forEach((a, index) => {
    if (a.area.left < outer.left - 1 || a.area.right > outer.right + 1 || a.area.top < outer.top - 1 || a.area.bottom > outer.bottom + 1)
      problems.push(`${a.name} leaves the rung`);
    if (a.box && a.shape.tagName === 'text') {
      const frame = a.box.querySelector(':scope > rect')!.getBoundingClientRect();
      if (a.area.left < frame.left || a.area.right > frame.right) problems.push(`${a.name} leaves its box`);
    }
    for (const b of shapes.slice(index + 1)) {
      const together = a.box && a.box === b.box;
      // Text areas include room for accents, so lines in one box may touch by a few pixels.
      if (together && (a.shape.tagName === 'rect' || b.shape.tagName === 'rect')) continue;
      if (covers(a.area, b.area, together ? 4 : 1)) problems.push(`${a.name} over ${b.name}`);
    }
  });
  return problems;
}

/** Draw every rung of a project, alone and against the rung before it, and report what overlaps. */
function checkRungs(source: string, skip = 0, take = Infinity): { rungs: number; problems: string[] } {
  const controller = parseDocumentString(source).data?.controller;
  const all = [...controller?.programs ?? [], ...controller?.aois ?? []].flatMap(owner => owner.routines).flatMap(routine => routine.rungs);
  const problems: string[] = [];
  all.slice(skip, skip + take).forEach((rung: NormalizedRung, offset) => {
    const index = skip + offset;
    flushSync(() => root.render(<>
      <InlineDiffRung model={buildRungModel(rung)} width={1000} />
      <InlineDiffRung model={buildInlineDiffModel({ oldRung: all[index - 1], newRung: rung })} width={1000} />
    </>));
    for (const drawing of document.querySelectorAll<SVGSVGElement>('[data-inline-diff-rung]')) problems.push(...findOverlaps(drawing));
  });
  return { rungs: all.length, problems };
}

/** One wide rung in a narrow diagram. */
function showWideRung(source: string) {
  const routine = parseDocumentString(source).data!.controller.programs[0].routines[0];
  flushSync(() => root.render(<VirtualizedLadderDiagram routine={routine} width={400} height={200} />));
}

Object.assign(window, { checkRungs, showWideRung });
