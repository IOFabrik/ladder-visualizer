import { bindRoutineInstructions } from '../src/parsers/bind-instructions';
import { parseRungSyntax } from '../src/parsers/rung-parser';
import type { RLLResolutionContext } from '../src/rll';
import type { NormalizedRung, ParsedRung } from '../src/types';

/** One raw rung with the bindings that document parsing would attach. */
export function boundRung(raw: string, resolution: RLLResolutionContext = {}, number = 0): NormalizedRung & ParsedRung {
  const rung = { number, raw, ...parseRungSyntax(raw) };
  bindRoutineInstructions({ name: 'Routine', type: 'RLL', rungs: [rung] }, resolution);
  return rung;
}
