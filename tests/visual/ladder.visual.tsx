import { createRoot } from 'react-dom/client';
import { buildInlineDiffModel, InlineDiffRung, parseDocumentString, VirtualizedLadderDiagram, type NormalizedRung } from '../../src';
import { boundRung } from '../bound-rung';
import recorded from '../fixtures/rll/sdk-v34.json';
import previousProject from '../fixtures/exploded-preview/day-of-week/previous.L5X?raw';
import currentProject from '../fixtures/exploded-preview/day-of-week/current.L5X?raw';
import '../../src/styles/index.css';

const context = { softwareRevision: '34.01', processorType: '1756-L73', aois: recorded.aois as never };
const recordedRung = (start: string, edit = (raw: string) => raw) =>
  boundRung(edit(recorded.cases.find(({ raw }) => raw.startsWith(start))!.raw), context, 0);

/** The rung with a comment and a contact that both versions of the project have. */
const commented = (source: string): NormalizedRung => (parseDocumentString(source).data?.resources ?? [])
  .flatMap(resource => resource.kind === 'routine' ? resource.data.rungs : []).find(rung => rung.comment === 'Check the selected date.')!;

const twoLegs = recordedRung('XIO(Slot4.Test_Interval.DN)');
const nestedBranch = recordedRung('[XIO(TestTimer.DN)');
const tallBox = recordedRung('JSR(SCP_DINT');
const longLabels = recordedRung('XIC(Slot4.Perform_Test)');
const plain = [twoLegs, nestedBranch, tallBox, longLabels, commented(currentProject)].map((rung, number) => ({ ...rung, number }));
const changed = [
  { newRung: twoLegs },
  { oldRung: nestedBranch },
  { oldRung: commented(previousProject), newRung: commented(currentProject) },
  { oldRung: tallBox, newRung: recordedRung('JSR(SCP_DINT', raw => raw.replace('1024', '4096')) },
  { oldRung: twoLegs, newRung: recordedRung('XIO(Slot4.Test_Interval.DN)', raw => raw.replace('Perform_Test', 'Start_Test')) },
];

const query = new URLSearchParams(window.location.search);
createRoot(document.getElementById('root')!).render(
  <main id="stage" className={query.get('theme') === 'dark' ? 'ladder-visualizer-dark' : ''} style={{ background: 'var(--lv-bg-primary)' }}>
    {query.get('rungs') === 'plain'
      ? <VirtualizedLadderDiagram rungs={plain} width={1240} height={3000} />
      : changed.map((versions, rungNumber) => (
        <div key={rungNumber}><InlineDiffRung model={buildInlineDiffModel({ ...versions, rungNumber })} width={1240} /></div>
      ))}
  </main>,
);
