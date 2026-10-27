import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { VirtualizedLadderDiagram } from '../../src/components/svg/VirtualizedLadderDiagram';
import { InlineDiffRung } from '../../src/components/svg/diff/InlineDiffRung';
import { buildInlineDiffModel } from '../../src/diff';
import { parseRungDetailed } from '../../src/parsers/rung-parser';
import { DARK_THEME, DEFAULT_THEME } from '../../src/types';
import type { NormalizedRung } from '../../src/types';
import type { RLLResolutionContext } from '../../src/rll';
import '../../src/styles/index.css';

const context: RLLResolutionContext = {
  softwareRevision: '34.01', processorType: '1756-L73',
  aois: [{ name: 'ScaleAOI', parameters: [
    { name: 'RawInput', usage: 'Input', dataType: 'REAL', required: true },
    { name: 'ScaledOutput', usage: 'Output', dataType: 'REAL', required: true },
  ] }],
};
function rung(number: number, raw: string, resolution?: RLLResolutionContext): NormalizedRung {
  const parsed = parseRungDetailed(raw, resolution);
  return { number, raw, elements: parsed.elements, instructions: parsed.instructions };
}
const verified = [
  rung(0, 'XIC(StartPermissive)OTE(MotorCommand);', context),
  rung(1, 'ADD(SourceOne,SourceTwo,Destination)TON(DelayTimer,?,?);', context),
  rung(2, 'JSR(SubRoutine,1,InputTag,ReturnTag)ScaleAOI(ScaleInstance,RawTag,ScaledTag);', context),
];
const oldRung = rung(3, 'JSR(SubRoutine,1,AnExtremelyLongPreviousInputArgument,ReturnTag);', context);
const newRung = rung(3, 'JSR(SubRoutine,1,UpdatedInput,ReturnTag);', context);
const fallback = [rung(4, 'XIC(StartPermissive)CUSTOM_BLOCK(FirstRawValue,SecondRawValue);')];
const partial = [rung(5, 'TON(HighResolutionTimer,?,?);', {
  softwareRevision: '38.00', processorType: '1756-L85E', lookupOperandType: () => 'TIMER_T',
})];
const theme = new URLSearchParams(window.location.search).get('theme') === 'dark' ? DARK_THEME : DEFAULT_THEME;
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main id="stage" style={{ background: theme.bgPrimary, color: theme.labelColor }}>
      <h1>RLL instruction bindings</h1>
      <h2>Verified v34 controller metadata</h2>
      <section data-rll-preview="verified">
        <VirtualizedLadderDiagram rungs={verified} width={1398} height={330} theme={theme} />
      </section>
      <h2>Comparison preserves raw argument position 2</h2>
      <section data-rll-preview="comparison">
        <InlineDiffRung model={buildInlineDiffModel({ oldRung, newRung })} width={1398} theme={theme} />
      </section>
      <h2>Metadata unavailable: generic blocks with raw arguments</h2>
      <section data-rll-preview="fallback">
        <VirtualizedLadderDiagram rungs={fallback} width={1398} height={120} theme={theme} />
      </section>
      <h2>v38 TIMER_T: independently established fields and unresolved positions</h2>
      <section data-rll-preview="partial">
        <VirtualizedLadderDiagram rungs={partial} width={1398} height={160} theme={theme} />
      </section>
    </main>
  </StrictMode>,
);
