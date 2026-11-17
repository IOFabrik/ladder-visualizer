import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  parseFile,
  parseDocumentString,
  parseDocumentFile,
  openExplodedPreview,
  VirtualizedLadderDiagram,
  FBDDiagram,
  InlineDiffRung,
  TagTable,
  SourceAttributeInspector,
  ControllerInfo,
  ProgramNavigator,
  AOIParameterTable,
  AOILocalTagTable,
  StructuredTextViewer,
  RawRoutineViewer,
  ModuleInfoTable,
  DataTypeTable,
  buildInlineDiffModel,
} from '../src';
import type { 
  NormalizedController,
  PlcDocument,
  NormalizedTag,
  NormalizedRoutine,
  NormalizedRung,
  NormalizedDataType,
  NormalizedAOI,
  NormalizedModule,
  Instruction,
  RungElement,
  BranchGroup,
  ExplodedPreviewRevision,
  InstructionContext,
  ParseResult,
} from '../src';
import { TabBar, TabData } from './TabBar';
import { useTabs } from './useTabs';
import { previewFolderSource } from './preview-folder';
import { PreviewComparisonPanel } from './PreviewComparisonPanel';

// Import the sanitized example as source text so the demo exercises the same
// public L5X parsing path as uploaded files.
import controllerSource from '../examples/ACDTestsWithAOI.L5X?raw';

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================

interface InlineDiffDemoScenario {
  oldRung: NormalizedRung;
  newRung: NormalizedRung;
  model: ReturnType<typeof buildInlineDiffModel>;
  highlights: string[];
}

interface InlineDiffDemoScenarioOption {
  id: string;
  label: string;
  description: string;
  scenario: InlineDiffDemoScenario;
}

function isBranchGroupElement(element: RungElement): element is BranchGroup {
  return 'type' in element && element.type === 'branch';
}

function cloneInstruction(instruction: Instruction): Instruction {
  return {
    ...instruction,
    operands: [...instruction.operands],
  };
}

function cloneRungElement(element: RungElement): RungElement {
  if (isBranchGroupElement(element)) {
    return {
      type: 'branch',
      branches: element.branches.map((leg) => leg.map(cloneRungElement)),
    };
  }

  return cloneInstruction(element);
}

function flattenInstructions(elements: RungElement[]): Instruction[] {
  const instructions: Instruction[] = [];

  for (const element of elements) {
    if (isBranchGroupElement(element)) {
      for (const leg of element.branches) {
        instructions.push(...flattenInstructions(leg));
      }
      continue;
    }

    instructions.push(element);
  }

  return instructions;
}

function createInstruction(
  mnemonic: string,
  category: Instruction['category'],
  operands: string[],
): Instruction {
  return {
    mnemonic,
    category,
    operands,
  };
}

function createBranch(...branches: BranchGroup['branches']): BranchGroup {
  return {
    type: 'branch',
    branches,
  };
}

function createDemoRung(number: number, elements: RungElement[], comment?: string): NormalizedRung {
  return {
    number,
    raw: `rung-${number}`,
    comment,
    elements,
    instructions: flattenInstructions(elements),
  };
}

function cloneRung(rung: NormalizedRung): NormalizedRung {
  const elements = rung.elements.map(cloneRungElement);

  return {
    ...rung,
    elements,
    instructions: flattenInstructions(elements),
  };
}

function hasBranchGroup(elements: RungElement[]): boolean {
  return elements.some((element) => {
    if (!isBranchGroupElement(element)) {
      return false;
    }

    return true;
  }) || elements.some((element) => {
    if (!isBranchGroupElement(element)) {
      return false;
    }

    return element.branches.some((leg) => hasBranchGroup(leg));
  });
}

function findDefaultInlineDiffRungIndex(routine: NormalizedRoutine): number {
  const branchIndex = routine.rungs.findIndex((rung) => hasBranchGroup(rung.elements));
  if (branchIndex >= 0) {
    return branchIndex;
  }

  return 0;
}

function getDemoOperandVariant(operand: string): string {
  if (/^[0-9.+-]+$/.test(operand)) {
    return `${operand}_REV`;
  }

  return `${operand}_REV`;
}

function getDemoMnemonicReplacement(instruction: Instruction): string | undefined {
  switch (instruction.category) {
    case 'input':
      return instruction.mnemonic === 'XIO' ? 'XIC' : 'XIO';
    case 'output':
      if (instruction.mnemonic === 'OTL') {
        return 'OTU';
      }
      return 'OTL';
    case 'compare':
      if (instruction.mnemonic === 'EQU') {
        return 'NEQ';
      }
      if (instruction.mnemonic === 'GEQ') {
        return 'GRT';
      }
      if (instruction.mnemonic === 'LES') {
        return 'LEQ';
      }
      return undefined;
    default:
      return undefined;
  }
}

function updateFirstInstruction(
  elements: RungElement[],
  updater: (instruction: Instruction) => void,
): boolean {
  for (const element of elements) {
    if (isBranchGroupElement(element)) {
      for (const leg of element.branches) {
        if (updateFirstInstruction(leg, updater)) {
          return true;
        }
      }
      continue;
    }

    updater(element);
    return true;
  }

  return false;
}

function createDemoContact(tagName: string): Instruction {
  return {
    mnemonic: 'XIC',
    category: 'input',
    operands: [tagName],
  };
}

function appendDemoBranchLeg(elements: RungElement[]): boolean {
  for (const element of elements) {
    if (isBranchGroupElement(element)) {
      element.branches.push([createDemoContact('DemoInlineDiffBranch')]);
      return true;
    }
  }

  for (const element of elements) {
    if (!isBranchGroupElement(element)) {
      continue;
    }

    for (const leg of element.branches) {
      if (appendDemoBranchLeg(leg)) {
        return true;
      }
    }
  }

  return false;
}

function appendDemoSeriesContact(elements: RungElement[]): void {
  const demoContact = createDemoContact('DemoInlineDiffSeries');
  const lastElement = elements[elements.length - 1];

  if (lastElement && !isBranchGroupElement(lastElement) && lastElement.category === 'output') {
    elements.splice(Math.max(elements.length - 1, 0), 0, demoContact);
    return;
  }

  elements.push(demoContact);
}

function describeRung(rung: NormalizedRung): string {
  const mnemonics = rung.instructions.slice(0, 3).map((instruction) => instruction.mnemonic).join(' -> ');
  return mnemonics ? `${mnemonics}${rung.instructions.length > 3 ? '...' : ''}` : 'Empty rung';
}

function createInlineDiffDemoScenario(rung: NormalizedRung): InlineDiffDemoScenario {
  const newRung = cloneRung(rung);
  const highlights: string[] = [];

  const updatedFirstInstruction = updateFirstInstruction(newRung.elements, (instruction) => {
    const previousMnemonic = instruction.mnemonic;
    const replacementMnemonic = getDemoMnemonicReplacement(instruction);
    const [firstOperand, ...restOperands] = instruction.operands;

    if (replacementMnemonic && replacementMnemonic !== instruction.mnemonic) {
      instruction.mnemonic = replacementMnemonic;
      highlights.push(`Swapped ${previousMnemonic} for ${replacementMnemonic}`);
    }

    if (firstOperand) {
      instruction.operands = [getDemoOperandVariant(firstOperand), ...restOperands];
      highlights.push('Edited the first operand');
    }
  });

  if (!updatedFirstInstruction) {
    appendDemoSeriesContact(newRung.elements);
    highlights.push('Inserted a demo contact to create a visible change');
  }

  if (appendDemoBranchLeg(newRung.elements)) {
    highlights.push('Added a parallel branch leg');
  } else {
    appendDemoSeriesContact(newRung.elements);
    highlights.push('Inserted an extra series contact');
  }

  newRung.comment = rung.comment
    ? `${rung.comment} (inline diff demo)`
    : 'Demo note: previewing a one-rung inline diff';
  highlights.push('Updated the rung comment');
  newRung.raw = `${rung.raw} // inline diff demo`;
  newRung.instructions = flattenInstructions(newRung.elements);

  return {
    oldRung: rung,
    newRung,
    model: buildInlineDiffModel({
      oldRung: rung,
      newRung,
    }),
    highlights,
  };
}

function createContactTextOnlyDemoScenario(): InlineDiffDemoScenario {
  const oldRung = createDemoRung(37, [
    createInstruction('XIC', 'input', ['Local:1:I.Data.0']),
    createInstruction('OTE', 'output', ['RunCmd']),
  ]);
  const newRung = createDemoRung(37, [
    createInstruction('XIC', 'input', ['Local:2:I.Data.1']),
    createInstruction('OTE', 'output', ['RunCmd']),
  ]);

  return {
    oldRung,
    newRung,
    model: buildInlineDiffModel({
      oldRung,
      newRung,
    }),
    highlights: [
      'Rung 37',
      'Text-only contact label change',
      'No mnemonic swap or structural insertion',
    ],
  };
}

function createCoilTextOnlyDemoScenario(): InlineDiffDemoScenario {
  const oldRung = createDemoRung(40, [
    createBranch(
      [createInstruction('OTE', 'output', ['Local:3:O.Data.0'])],
      [createInstruction('OTE', 'output', ['RunCmd'])],
    ),
  ]);
  const newRung = createDemoRung(40, [
    createBranch(
      [createInstruction('OTE', 'output', ['Local:4:O.Data.1'])],
      [createInstruction('OTE', 'output', ['RunCmd'])],
    ),
  ]);

  return {
    oldRung,
    newRung,
    model: buildInlineDiffModel({
      oldRung,
      newRung,
    }),
    highlights: [
      'Rung 40',
      'Text-only coil label change',
      'Branch-contained label diff without structural replacement',
    ],
  };
}

function createSingleOperandBoxTextOnlyDemoScenario(): InlineDiffDemoScenario {
  const oldRung = createDemoRung(41, [
    createInstruction('MOV', 'math', ['MotorStartPermissiveSignal', 'DestTag']),
  ]);
  const newRung = createDemoRung(41, [
    createInstruction('MOV', 'math', ['MotorStartPermissiveBypassSignal', 'DestTag']),
  ]);

  return {
    oldRung,
    newRung,
    model: buildInlineDiffModel({
      oldRung,
      newRung,
    }),
    highlights: [
      'Rung 41',
      'Single-row box operand text change',
      'One changed operand stays inside the existing box row',
    ],
  };
}

function createMultiOperandBoxTextOnlyDemoScenario(): InlineDiffDemoScenario {
  const oldRung = createDemoRung(42, [
    createInstruction('CPT', 'math', ['MotorSpeedSource', 'ScaleFactorA', 'DestTag']),
  ]);
  const newRung = createDemoRung(42, [
    createInstruction('CPT', 'math', ['MotorSpeedFallback', 'ScaleFactorB', 'DestTag']),
  ]);

  return {
    oldRung,
    newRung,
    model: buildInlineDiffModel({
      oldRung,
      newRung,
    }),
    highlights: [
      'Rung 42',
      'Stable multi-row box operand diff',
      'Two changed operands render in place inside one CPT box',
    ],
  };
}

function createReorderedBoxOperandsDemoScenario(): InlineDiffDemoScenario {
  const oldRung = createDemoRung(43, [
    createInstruction('MOV', 'math', ['Source_A', 'Dest_A']),
  ]);
  const newRung = createDemoRung(43, [
    createInstruction('MOV', 'math', ['Dest_A', 'Source_A']),
  ]);

  return {
    oldRung,
    newRung,
    model: buildInlineDiffModel({
      oldRung,
      newRung,
    }),
    highlights: [
      'Rung 43',
      'Reordered box operands stay structural',
      'Expected old/new replacement pair because operand mapping is ambiguous',
    ],
  };
}

function InlineDiffDemoPanel({ routine, programLabel }: { routine: NormalizedRoutine; programLabel: string }) {
  const [selectedRungIndex, setSelectedRungIndex] = useState(() => findDefaultInlineDiffRungIndex(routine));
  const [selectedScenarioId, setSelectedScenarioId] = useState('synthetic-routine');

  useEffect(() => {
    setSelectedRungIndex(findDefaultInlineDiffRungIndex(routine));
  }, [routine]);

  const selectedRung = routine.rungs[selectedRungIndex] ?? null;
  const selectId = `inline-diff-rung-select-${programLabel.replace(/\s+/g, '-').toLowerCase()}-${routine.name.replace(/\s+/g, '-').toLowerCase()}`;
  const scenarioSelectId = `inline-diff-scenario-select-${programLabel.replace(/\s+/g, '-').toLowerCase()}-${routine.name.replace(/\s+/g, '-').toLowerCase()}`;
  const routineScenario = useMemo(() => {
    if (!selectedRung) {
      return null;
    }

    return createInlineDiffDemoScenario(selectedRung);
  }, [selectedRung]);
  const scenarioOptions = useMemo<InlineDiffDemoScenarioOption[]>(() => {
    const options: InlineDiffDemoScenarioOption[] = [];

    if (routineScenario) {
      options.push({
        id: 'synthetic-routine',
        label: `Routine-based synthetic diff (Rung ${selectedRung?.number ?? 'n/a'})`,
        description: 'Mixed diff generated from the selected routine rung with structural and comment changes.',
        scenario: routineScenario,
      });
    }

    options.push(
      {
        id: 'text-only-contact',
        label: 'Text-only contact label diff (Rung 37)',
        description: 'Top-level contact label change rendered in the native contact label slot.',
        scenario: createContactTextOnlyDemoScenario(),
      },
      {
        id: 'text-only-coil',
        label: 'Text-only coil label diff (Rung 40)',
        description: 'Branch-contained coil label change rendered in the native coil label slot.',
        scenario: createCoilTextOnlyDemoScenario(),
      },
      {
        id: 'text-only-box-single-operand',
        label: 'Single-row box operand diff (Rung 41)',
        description: 'Baseline box case where one operand changes and the diff stays inside one MOV operand row.',
        scenario: createSingleOperandBoxTextOnlyDemoScenario(),
      },
      {
        id: 'text-only-box-multi-operand',
        label: 'Multi-row box operand diff (Rung 42)',
        description: 'Two fixed-position operand edits stay text-only and render as stacked old/new values inside one CPT box.',
        scenario: createMultiOperandBoxTextOnlyDemoScenario(),
      },
      {
        id: 'box-reordered-operands-structural',
        label: 'Reordered box operands fallback (Rung 43)',
        description: 'Operand reordering remains structural, so the demo should show separate old and new MOV segments.',
        scenario: createReorderedBoxOperandsDemoScenario(),
      },
    );

    return options;
  }, [routineScenario, selectedRung]);
  const selectedScenario = scenarioOptions.find((option) => option.id === selectedScenarioId) ?? scenarioOptions[0] ?? null;
  const scenario = selectedScenario?.scenario ?? null;

  const selectedRungHasBranch = useMemo(
    () => (selectedRung ? hasBranchGroup(selectedRung.elements) : false),
    [selectedRung],
  );

  if (routine.rungs.length === 0) {
    return (
      <div style={styles.emptyState}>
        <p style={styles.emptyStateTitle}>No Rungs Available</p>
        <p style={styles.emptyStateText}>This routine does not contain ladder rungs to compare.</p>
      </div>
    );
  }

  if (!scenario) {
    return (
      <div style={styles.emptyState}>
        <p style={styles.emptyStateTitle}>Unable To Build Demo Diff</p>
        <p style={styles.emptyStateText}>The selected rung could not be converted into an inline diff preview.</p>
      </div>
    );
  }

  const diffWidth = Math.max(1200, scenario.newRung.instructions.length * 150);

  return (
    <div style={styles.inlineDiffDemoPanel}>
      <div style={styles.inlineDiffDemoHeader}>
        <div>
          <h2 style={styles.inlineDiffDemoTitle}>One-Rung Inline Diff</h2>
          <p style={styles.inlineDiffDemoDescription}>
            Review preview for {programLabel} / {routine.name}. Choose between the routine-based synthetic diff and targeted contact, coil, and box instruction examples.
          </p>
        </div>
        <div style={styles.inlineDiffDemoControls}>
          <label style={styles.inlineDiffDemoLabel} htmlFor={scenarioSelectId}>
            Scenario
          </label>
          <select
            id={scenarioSelectId}
            value={selectedScenario?.id ?? ''}
            onChange={(event) => setSelectedScenarioId(event.target.value)}
            style={styles.inlineDiffDemoSelect}
          >
            {scenarioOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          {selectedScenario?.id === 'synthetic-routine' && (
            <>
          <label style={styles.inlineDiffDemoLabel} htmlFor={selectId}>
            Demo rung
          </label>
          <select
            id={selectId}
            value={selectedRungIndex}
            onChange={(event) => setSelectedRungIndex(Number(event.target.value))}
            style={styles.inlineDiffDemoSelect}
          >
            {routine.rungs.map((rung, index) => (
              <option key={`${routine.name}-${rung.number}-${index}`} value={index}>
                {`Rung ${rung.number} - ${describeRung(rung)}`}
              </option>
            ))}
          </select>
            </>
          )}
        </div>
      </div>

      <p style={styles.inlineDiffDemoScenarioDescription}>{selectedScenario?.description}</p>

      <div style={styles.inlineDiffDemoMetaRow}>
        <div style={styles.inlineDiffDemoMetaCard}>
          <span style={styles.inlineDiffDemoMetaLabel}>Scenario</span>
          <strong style={styles.inlineDiffDemoMetaValue}>{selectedScenario?.label ?? 'Unavailable'}</strong>
        </div>
        <div style={styles.inlineDiffDemoMetaCard}>
          <span style={styles.inlineDiffDemoMetaLabel}>Preview state</span>
          <strong style={styles.inlineDiffDemoMetaValue}>{scenario.model.rungState}</strong>
        </div>
        <div style={styles.inlineDiffDemoMetaCard}>
          <span style={styles.inlineDiffDemoMetaLabel}>Structural changes</span>
          <strong style={styles.inlineDiffDemoMetaValue}>{scenario.model.hasStructuralChanges ? 'Yes' : 'No'}</strong>
        </div>
        <div style={styles.inlineDiffDemoMetaCard}>
          <span style={styles.inlineDiffDemoMetaLabel}>Branch coverage</span>
          <strong style={styles.inlineDiffDemoMetaValue}>
            {selectedScenario?.id === 'synthetic-routine'
              ? selectedRungHasBranch
                ? 'Selected rung includes branches'
                : 'Series-only fallback'
              : scenario.model.nodes.some((node) => node.kind === 'branch')
                ? 'Scenario includes branches'
                : 'Series-only scenario'}
          </strong>
        </div>
      </div>

      <div style={styles.inlineDiffDemoHighlights}>
        {scenario.highlights.map((highlight) => (
          <span key={highlight} style={styles.inlineDiffDemoHighlightPill}>
            {highlight}
          </span>
        ))}
      </div>

      <div style={styles.inlineDiffDemoCanvas}>
        <div style={styles.inlineDiffDemoCanvasInner}>
          <InlineDiffRung model={scenario.model} width={diffWidth} />
        </div>
      </div>

      <div style={styles.inlineDiffDemoRawGrid}>
        <section style={styles.inlineDiffDemoRawCard}>
          <div style={styles.inlineDiffDemoRawHeader}>Original rung</div>
          <pre style={styles.inlineDiffDemoRawText}>{scenario.oldRung.raw}</pre>
        </section>
        <section style={styles.inlineDiffDemoRawCard}>
          <div style={styles.inlineDiffDemoRawHeader}>Demo-updated rung</div>
          <pre style={styles.inlineDiffDemoRawText}>{scenario.newRung.raw}</pre>
        </section>
      </div>
    </div>
  );
}

type LoadJob = { generation: number; abort: AbortController };

export default function App() {
  const [controller, setController] = useState<NormalizedController | null>(null);
  const [document, setDocument] = useState<PlcDocument | null>(null);
  const [previewRevision, setPreviewRevision] = useState<ExplodedPreviewRevision | null>(null);
  const [instructionContext, setInstructionContext] = useState<InstructionContext>();
  const [selectedRung, setSelectedRung] = useState<{ routine: NormalizedRoutine; rung: NormalizedRung } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [comparisonView, setComparisonView] = useState<'closed' | 'compare' | 'cached-browse'>('closed');
  const load = useRef<{ generation: number; abort?: AbortController }>({ generation: 0 });
  const { tabs, activeTabId, openTab, closeTab, selectTab, closeAllTabs } = useTabs();

  const isCurrent = useCallback((job: LoadJob) => load.current.generation === job.generation && !job.abort.signal.aborted, []);
  const cancelBrowse = useCallback(() => {
    const previous = load.current, generation = previous.generation + 1;
    load.current = { generation }; previous.abort?.abort();
    return generation;
  }, []);
  const beginLoad = useCallback((): LoadJob => {
    const job = { generation: cancelBrowse(), abort: new AbortController() };
    load.current = job;
    setComparisonView('closed');
    setIsLoading(true); setError(null); closeAllTabs();
    setController(null); setDocument(null); setPreviewRevision(null); setInstructionContext(undefined); setSelectedRung(null);
    return job;
  }, [closeAllTabs, cancelBrowse]);
  const publish = useCallback((job: LoadJob, result: ParseResult<PlcDocument | NormalizedController>, name: string | null, revision: ExplodedPreviewRevision | null = null) => {
    if (!isCurrent(job)) return;
    if (!result.success || !result.data) throw new Error(result.errors?.map(issue => issue.message).join(', ') || 'Failed to open project');
    const sourceDocument = 'resources' in result.data ? result.data : null;
    setDocument(sourceDocument);
    setController(sourceDocument ? sourceDocument.resources.find(resource => resource.kind === 'controller')?.data ?? null : result.data as NormalizedController);
    setPreviewRevision(revision); setInstructionContext(result.context); setFileName(name);
  }, [isCurrent]);

  const browseRevision = useCallback((revision: ExplodedPreviewRevision, name: string) => {
    // Publish the captured, finalized document; keep the pair panel and its jobs alive.
    const job = { generation: cancelBrowse(), abort: new AbortController() };
    load.current = job;
    closeAllTabs(); setSelectedRung(null); setError(null); setIsLoading(false);
    publish(job, revision.parseResult, name, revision);
    setComparisonView('cached-browse');
  }, [cancelBrowse, closeAllTabs, publish]);

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    const job = beginLoad();
    try {
      const options = { signal: job.abort.signal };
      const result = file.name.toLowerCase().endsWith('.json') ? await parseFile(file, options) : await parseDocumentFile(file, options);
      publish(job, result, file.name);
    } catch (err) {
      if (isCurrent(job)) setError(err instanceof Error ? err.message : 'Failed to open file');
    } finally { if (isCurrent(job)) setIsLoading(false); }
  }, [beginLoad, publish, isCurrent]);

  const handleFolderUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    // FileList is live: capture it before resetting the input or awaiting reads.
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
    if (!files.length) return;
    const job = beginLoad();
    try {
      const selected = previewFolderSource(files);
      const revision = await openExplodedPreview(selected.source, { signal: job.abort.signal });
      publish(job, revision.parseResult, selected.name, revision);
    } catch (err) {
      if (isCurrent(job)) setError(err instanceof Error ? err.message : 'Failed to open preview folder');
    } finally { if (isCurrent(job)) setIsLoading(false); }
  }, [beginLoad, publish, isCurrent]);

  const handleLoadDemo = useCallback(() => {
    const job = beginLoad();
    try { publish(job, parseDocumentString(controllerSource, 'l5x', { signal: job.abort.signal }), null); }
    catch (err) { if (isCurrent(job)) setError(err instanceof Error ? err.message : 'Failed to load demo data'); }
    finally { if (isCurrent(job)) setIsLoading(false); }
  }, [beginLoad, publish, isCurrent]);

  useEffect(() => {
    handleLoadDemo();
    return () => { cancelBrowse(); };
  }, [handleLoadDemo, cancelBrowse]);

  // Get active tab data for navigator highlight
  const activeTabData = useMemo(() => {
    if (!activeTabId) return null;
    const tab = tabs.find(t => t.id === activeTabId);
    return tab?.data || null;
  }, [activeTabId, tabs]);

  // Derive selected routine from active tab for navigator
  const selectedRoutine = useMemo(() => {
    if (activeTabData?.type === 'routine') {
      return { programIndex: activeTabData.programIndex, routineIndex: activeTabData.routineIndex };
    }
    return null;
  }, [activeTabData]);

  // Derive selected AOI routine from active tab for navigator
  const selectedAOIRoutine = useMemo(() => {
    if (activeTabData?.type === 'aoi-routine') {
      return { aoiName: activeTabData.aoiName, routineIndex: activeTabData.routineIndex };
    }
    return null;
  }, [activeTabData]);

  const selectedNavigatorItemId = useMemo(() => {
    if (activeTabData?.type === 'properties') return activeTabData.navigatorItemId;
    if (activeTabData?.type === 'data-type') {
      return `dt-${activeTabData.dataTypeName}`;
    }
    return undefined;
  }, [activeTabData]);

  // Get all data types for DataTypeTable
  const allDataTypes = useMemo(() => {
    if (!controller) return [];
    return controller.dataTypeCatalog ?? controller.dataTypes;
  }, [controller]);

  const openProperties = useCallback((value: object, id: string, title: string, navigatorItemId?: string) => {
    openTab({ type: 'properties', value, id, navigatorItemId }, `${title} Properties`);
  }, [openTab]);

  const openTagProperties = useCallback((tag: NormalizedTag, tagIndex: number, programIndex?: number) => {
    openProperties(tag, `tag-${programIndex ?? 'controller'}-${tagIndex}`, tag.name,
      programIndex === undefined ? `motion-tag-${tagIndex}` : undefined);
  }, [openProperties]);

  // Tab chrome and the optional property panel are rendered once below.
  const renderTabContent = (tabData: TabData) => {
    if (tabData.type === 'preview-source') {
      const bytes = tabData.revision.readRaw(tabData.filePath);
      return <section aria-label={/\.st$/i.test(tabData.filePath) ? 'Original preview ST' : 'Original preview XML'} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
        <h2 style={{ fontSize: 14 }}>{tabData.filePath}</h2>
        {bytes ? <pre style={{ overflow: 'auto', flex: 1, whiteSpace: 'pre', margin: 0 }}><code>{new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)}</code></pre>
          : <p>The original source is unavailable.</p>}
      </section>;
    }
    if (!controller) return null;
    switch (tabData.type) {
      case 'properties':
        return <SourceAttributeInspector document={document ?? undefined} value={tabData.value} />;
      case 'controller-info':
        return <ControllerInfo controller={controller} document={document ?? undefined} />;
      case 'controller-tags':
        return <TagTable tags={controller.tags} dataTypes={allDataTypes}
          onTagSelect={tag => openTagProperties(tag, controller.tags.indexOf(tag))} />;
      case 'program-tags': {
        const tags = controller.programs[tabData.programIndex]?.tags ?? [];
        return <TagTable tags={tags} dataTypes={allDataTypes}
          onTagSelect={tag => openTagProperties(tag, tags.indexOf(tag), tabData.programIndex)} />;
      }
      case 'data-type': {
        const dataType = allDataTypes.find(type => type.name === tabData.dataTypeName);
        return dataType ? <DataTypeTable dataType={dataType} allDataTypes={allDataTypes}
          onDataTypeSelect={target => openTab({ type: 'data-type', dataTypeName: target.name, propertyOwner: target }, target.name)} />
          : <p>Data type not found</p>;
      }
      case 'aoi-parameters': case 'aoi-local-tags': {
        const aoi = controller.aois.find(aoi => aoi.name === tabData.aoiName);
        if (!aoi) return <p>AOI not found</p>;
        return tabData.type === 'aoi-parameters' ? <AOIParameterTable parameters={aoi.parameters} />
          : <AOILocalTagTable localTags={aoi.localTags} />;
      }
      case 'routine': case 'aoi-routine': {
        const routine = tabData.type === 'routine'
          ? controller.programs[tabData.programIndex]?.routines[tabData.routineIndex]
          : controller.aois.find(aoi => aoi.name === tabData.aoiName)?.routines[tabData.routineIndex];
        if (!routine) return <p>Routine not found</p>;
        const selected = selectedRung?.routine === routine ? selectedRung : null;
        const resource = document?.resources.find(item => item.data === (selected?.rung ?? routine));
        const original = resource && previewRevision?.resolveSource(resource.sourcePath)[0];
        const routineResource = document?.resources.find(item => item.kind === 'routine' && item.data === routine);
        const stFiles = new Map<string, string | undefined>();
        if (previewRevision && routineResource) for (let index = 0; index < (routine.stContent?.length ?? 0); index++) {
          for (const origin of previewRevision.resolveSource({ resourceId: routineResource.id, field: `stContent.${index}.text` })) {
            if (origin.kind === 'structured-text') stFiles.set(origin.filePath, origin.onlineEditType);
          }
        }
        const body = routine.type === 'ST'
          ? <StructuredTextViewer routine={routine} style={{ width: '100%', height: '100%' }} />
          : routine.type === 'FBD' && routine.fbd
            ? <FBDDiagram body={routine.fbd} width="100%" height="100%" showControls />
            : routine.rawSource && routine.type !== 'RLL'
              ? <RawRoutineViewer routine={routine} style={{ width: '100%', height: '100%' }} />
              : routine.type === 'RLL'
                ? <VirtualizedLadderDiagram routine={routine} instructionContext={instructionContext}
                  onRungSelect={previewRevision ? rung => setSelectedRung({ routine, rung }) : undefined}
                  style={{ width: '100%', height: '100%' }} />
                : <p style={styles.emptyStateText}>{routine.type} Visualization Not Supported</p>;
        return <div style={styles.routineTabContent}>
          {previewRevision && <div style={styles.routineToolbar}>
            <span style={styles.routineToolbarText}>{selected ? `Rung ${selected.rung.number} selected` : 'Routine source'}</span>
            <button style={styles.routineToolbarButton} disabled={!original} onClick={() => {
              if (original) openTab({ type: 'preview-source', revision: previewRevision, filePath: original.filePath }, original.filePath.split('/').pop()!);
            }}>Open original XML</button>
            {[...stFiles].map(([filePath, variant]) => <button key={filePath} style={styles.routineToolbarButton} onClick={() => {
              openTab({ type: 'preview-source', revision: previewRevision, filePath }, filePath.split('/').pop()!);
            }}>Open original ST{stFiles.size > 1 ? ` (${variant === undefined ? 'base' : variant || 'empty edit variant'})` : ''}</button>)}
          </div>}
          {routine.type === 'RLL' && tabData.type === 'routine' && <div style={styles.routineToolbar}>
            <div style={styles.routineToolbarText}>Open a synthetic one-rung diff preview for this routine.</div>
            <button style={styles.routineToolbarButton} onClick={() => openTab({
              type: 'inline-diff-demo', programIndex: tabData.programIndex, routineIndex: tabData.routineIndex,
            }, `${routine.name} Diff Demo`)}>Open One-Rung Inline Diff</button>
          </div>}
          <div style={styles.ladderContent}>{body}</div>
        </div>;
      }
      case 'inline-diff-demo': {
        const program = controller.programs[tabData.programIndex];
        const routine = program?.routines[tabData.routineIndex];
        return routine ? <InlineDiffDemoPanel routine={routine} programLabel={program.name} /> : <p>Routine not found</p>;
      }
      case 'module': {
        const module = controller.modules.find(module => module.id === tabData.moduleId);
        return module ? <ModuleInfoTable module={module} document={document ?? undefined} /> : <p>Module not found</p>;
      }
    }
  };

  // Render main content based on active tab
  const renderMainContent = () => {
    if (!controller) return null;

    if (tabs.length === 0) {
      return (
        <div style={styles.emptyState}>
          <p style={styles.emptyStateTitle}>No Content Selected</p>
          <p style={styles.emptyStateText}>Select an item from the navigation panel to view its contents</p>
        </div>
      );
    }

    // Render all tabs (keeping inactive ones mounted but hidden for performance)
    return (
      <>
        {tabs.map(tab => <div key={tab.id} style={{ ...styles.infoPanelContent, display: tab.id === activeTabId ? 'flex' : 'none' }}>
          {tab.data.propertyOwner && <details style={{ flexShrink: 0, marginBottom: 8 }}>
            <summary>Properties</summary>
            <div style={{ height: 300, paddingTop: 8 }}>
              <SourceAttributeInspector document={document ?? undefined} value={tab.data.propertyOwner} />
            </div>
          </details>}
          {renderTabContent(tab.data)}
        </div>)}
      </>
    );
  };

  // Event handlers for navigator selections
  const handleRoutineSelect = useCallback((programIndex: number, routineIndex: number, routine: NormalizedRoutine) => {
    openTab(
      { type: 'routine', programIndex, routineIndex, propertyOwner: routine },
      routine.name
    );
  }, [openTab]);

  const handleControllerTagsSelect = useCallback(() => {
    openTab({ type: 'controller-tags' }, 'Controller Tags');
  }, [openTab]);

  const handleProgramTagsSelect = useCallback((programIndex: number) => {
    if (!controller) return;
    const program = controller.programs[programIndex];
    openTab(
      { type: 'program-tags', programIndex, programName: program.name },
      `${program.name} Tags`
    );
  }, [controller, openTab]);

  const handleControllerInfoSelect = useCallback(() => {
    openTab({ type: 'controller-info' }, 'Controller Info');
  }, [openTab]);

  const handleDataTypeSelect = useCallback((dataType: NormalizedDataType) => {
    openTab(
      { type: 'data-type', dataTypeName: dataType.name, propertyOwner: dataType },
      dataType.name
    );
  }, [openTab]);

  const handleAOIParametersSelect = useCallback((aoi: NormalizedAOI) => {
    openTab(
      { type: 'aoi-parameters', aoiName: aoi.name, propertyOwner: aoi },
      `${aoi.name} Parameters`
    );
  }, [openTab]);

  const handleAOILocalTagsSelect = useCallback((aoi: NormalizedAOI) => {
    openTab(
      { type: 'aoi-local-tags', aoiName: aoi.name, propertyOwner: aoi },
      `${aoi.name} Local Tags`
    );
  }, [openTab]);

  const handleAOIRoutineSelect = useCallback((aoi: NormalizedAOI, routineIndex: number, routine: NormalizedRoutine) => {
    openTab(
      { type: 'aoi-routine', aoiName: aoi.name, routineIndex, propertyOwner: routine },
      `${aoi.name}:${routine.name}`
    );
  }, [openTab]);

  const handleModuleSelect = useCallback((module: NormalizedModule) => {
    openTab(
      { type: 'module', moduleId: module.id, moduleName: module.name },
      module.catalogNumber ? `${module.name} (${module.catalogNumber})` : module.name
    );
  }, [openTab]);

  return (
    <div style={styles.app}>
      {/* Header with file controls */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <h1 style={styles.title}>Ladder Logic Visualizer</h1>
          <span style={styles.fileName}>{comparisonView === 'compare' ? 'Preview comparison' : isLoading ? 'Loading project...' : fileName ?? 'Demo Data'}</span>
        </div>
        <div style={styles.headerRight}>
          {comparisonView === 'cached-browse' && <button style={styles.headerButton} onClick={() => setComparisonView('compare')}>Return to comparison</button>}
          <button style={styles.headerButton} disabled={comparisonView === 'compare'} onClick={() => {
            cancelBrowse(); closeAllTabs(); setError(null); setIsLoading(false); setComparisonView('compare');
          }}>Compare preview folders</button>
          <button style={styles.headerButton} onClick={handleLoadDemo}>
            Load Demo
          </button>
          <label style={styles.uploadLabel}>
            <input
              type="file"
              aria-label="Open project file"
              onChange={handleFileUpload}
              accept=".json,.l5x,.L5X"
              style={{ display: 'none' }}
            />
            <span style={styles.headerButton}>Upload File</span>
          </label>
          <label style={styles.uploadLabel}>
            <input type="file" aria-label="Open preview folder" {...{ webkitdirectory: '' }} multiple
              onChange={handleFolderUpload} style={{ display: 'none' }} />
            <span style={styles.headerButton}>Open Preview Folder</span>
          </label>
          <span style={styles.formatHint}>.json, .l5x</span>
        </div>
      </header>

      {/* Controls stay available while an older asynchronous load is pending. */}
      {comparisonView !== 'closed' && <div hidden={comparisonView !== 'compare'} style={comparisonView === 'compare' ? { display: 'flex', flex: 1, minHeight: 0 } : { display: 'none' }}>
        <PreviewComparisonPanel onBrowse={browseRevision} />
      </div>}
      {comparisonView === 'compare' ? null : error ? <div style={{ ...styles.errorContainer, flex: 1, height: 'auto' }}>
        <h1 style={styles.errorTitle}>Error Loading Controller Data</h1>
        <p style={styles.errorMessage}>{error}</p>
      </div> : !controller || isLoading ? <div role="status" aria-label="Loading project" style={{ ...styles.loadingContainer, flex: 1, height: 'auto' }}>
        <p>{isLoading ? 'Loading project...' : 'Loading controller data...'}</p>
      </div> : <main style={styles.main}>
        <div style={styles.ladderLayout}>
          {/* Sidebar */}
          <aside style={styles.sidebar}>
            <ProgramNavigator key={load.current.generation}
              controller={controller}
              programs={controller.programs}
              selectedRoutine={selectedRoutine ?? undefined}
              selectedAOIRoutine={selectedAOIRoutine ?? undefined}
              selectedItemId={selectedNavigatorItemId}
              onRoutineSelect={handleRoutineSelect}
              onProgramSelect={(program, index) => openProperties(program, `program-${index}`, program.name, `program-${index}`)}
              onTaskSelect={(task, index) => openProperties(task, `task-${index}`, task.name, `task-${index}`)}
              onControllerTagsSelect={handleControllerTagsSelect}
              onProgramTagsSelect={handleProgramTagsSelect}
              onControllerInfoSelect={handleControllerInfoSelect}
              onDataTypeSelect={handleDataTypeSelect}
              onModuleSelect={handleModuleSelect}
              onMotionTagSelect={openTagProperties}
              onAOIParametersSelect={handleAOIParametersSelect}
              onAOILocalTagsSelect={handleAOILocalTagsSelect}
              onAOIRoutineSelect={handleAOIRoutineSelect}
            />
          </aside>

          {/* Main Content Area */}
          <div style={styles.diagramContainer}>
            <TabBar
              tabs={tabs}
              activeTabId={activeTabId}
              onTabSelect={selectTab}
              onTabClose={closeTab}
            />
            <div style={styles.tabContent}>
              {renderMainContent()}
            </div>
          </div>
        </div>
      </main>}
    </div>
  );
}

// Studio 5000-inspired color scheme
const colors = {
  primary: '#2b579a',
  primaryDark: '#1e3f6f',
  secondary: '#4a7c59',
  background: '#e8e8e8',
  surface: '#ffffff',
  border: '#c0c0c0',
  text: '#333333',
  textLight: '#666666',
};

const styles: Record<string, React.CSSProperties> = {
  app: {
    height: '100%',
    backgroundColor: colors.background,
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    backgroundColor: colors.primaryDark,
    color: 'white',
    padding: '8px 16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '8px',
    borderBottom: `2px solid ${colors.primary}`,
    flexShrink: 0,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    minWidth: 0,
    flexWrap: 'wrap',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  title: {
    margin: 0,
    fontSize: '16px',
    fontWeight: 600,
  },
  fileName: {
    fontSize: '12px',
    opacity: 0.9,
    padding: '2px 8px',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: '3px',
  },
  headerButton: {
    padding: '6px 12px',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    color: 'white',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 500,
    whiteSpace: 'nowrap',
  },
  uploadLabel: {
    display: 'inline-block',
    cursor: 'pointer',
  },
  formatHint: {
    fontSize: '11px',
    opacity: 0.7,
    marginLeft: '4px',
  },
  main: {
    flex: 1,
    padding: '8px',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  ladderLayout: {
    display: 'flex',
    gap: '8px',
    flex: 1,
    overflow: 'hidden',
  },
  sidebar: {
    width: '260px',
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
  },
  diagramContainer: {
    flex: 1,
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minWidth: 0,
    minHeight: 0,
  },
  tabContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minHeight: 0,
    position: 'relative' as const,
  },
  ladderContent: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
  },
  routineTabContent: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
  },
  routineToolbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '10px 12px',
    borderBottom: `1px solid ${colors.border}`,
    backgroundColor: '#f4f6f8',
    flexShrink: 0,
  },
  routineToolbarText: {
    fontSize: '12px',
    color: colors.textLight,
  },
  routineToolbarButton: {
    padding: '6px 10px',
    borderRadius: '4px',
    border: `1px solid ${colors.primary}`,
    backgroundColor: colors.surface,
    color: colors.primaryDark,
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  inlineDiffDemoPanel: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '16px',
    overflow: 'auto',
    backgroundColor: '#f4f6f8',
    minHeight: 0,
  },
  inlineDiffDemoHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '16px',
    flexWrap: 'wrap',
  },
  inlineDiffDemoTitle: {
    margin: 0,
    fontSize: '18px',
    color: colors.text,
  },
  inlineDiffDemoDescription: {
    margin: '6px 0 0 0',
    fontSize: '13px',
    lineHeight: 1.5,
    color: colors.textLight,
    maxWidth: '720px',
  },
  inlineDiffDemoScenarioDescription: {
    margin: '0',
    fontSize: '13px',
    lineHeight: 1.5,
    color: colors.text,
  },
  inlineDiffDemoControls: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: '280px',
  },
  inlineDiffDemoLabel: {
    fontSize: '12px',
    color: colors.textLight,
    fontWeight: 600,
  },
  inlineDiffDemoSelect: {
    padding: '8px 10px',
    borderRadius: '4px',
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: '13px',
  },
  inlineDiffDemoMetaRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '12px',
  },
  inlineDiffDemoMetaCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    padding: '12px',
    borderRadius: '6px',
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.surface,
  },
  inlineDiffDemoMetaLabel: {
    fontSize: '11px',
    color: colors.textLight,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.04em',
  },
  inlineDiffDemoMetaValue: {
    fontSize: '15px',
    color: colors.text,
  },
  inlineDiffDemoHighlights: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  inlineDiffDemoHighlightPill: {
    padding: '6px 10px',
    borderRadius: '999px',
    backgroundColor: '#e8eef7',
    color: colors.primaryDark,
    fontSize: '12px',
    fontWeight: 600,
  },
  inlineDiffDemoCanvas: {
    borderRadius: '6px',
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.surface,
    overflow: 'auto',
  },
  inlineDiffDemoCanvasInner: {
    minWidth: '100%',
    padding: '12px',
  },
  inlineDiffDemoRawGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '12px',
  },
  inlineDiffDemoRawCard: {
    borderRadius: '6px',
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  inlineDiffDemoRawHeader: {
    padding: '10px 12px',
    borderBottom: `1px solid ${colors.border}`,
    backgroundColor: '#f8f9fb',
    fontSize: '12px',
    fontWeight: 600,
    color: colors.text,
  },
  inlineDiffDemoRawText: {
    margin: 0,
    padding: '12px',
    whiteSpace: 'pre-wrap' as const,
    wordBreak: 'break-word' as const,
    fontSize: '12px',
    lineHeight: 1.5,
    color: colors.text,
    backgroundColor: colors.surface,
    overflow: 'auto',
  },
  noSelection: {
    color: colors.textLight,
    textAlign: 'center',
    padding: '40px',
    fontSize: '13px',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: '40px',
    backgroundColor: '#f5f5f5',
  },
  emptyStateTitle: {
    fontSize: '16px',
    fontWeight: 600,
    color: '#666666',
    marginBottom: '8px',
  },
  emptyStateText: {
    fontSize: '13px',
    color: '#999999',
    textAlign: 'center',
    maxWidth: '300px',
    lineHeight: 1.5,
  },
  infoPanelContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    padding: '12px',
    minHeight: 0,
  },
  loadingContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    fontSize: '14px',
    color: colors.textLight,
  },
  errorContainer: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    padding: '24px',
  },
  errorTitle: {
    color: '#d32f2f',
    marginBottom: '16px',
  },
  errorMessage: {
    color: colors.textLight,
    maxWidth: '600px',
    textAlign: 'center',
    fontSize: '13px',
    marginBottom: '20px',
  },
  errorActions: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
  },
  button: {
    padding: '8px 16px',
    backgroundColor: colors.primary,
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 500,
  },
  buttonLabel: {
    display: 'inline-block',
    cursor: 'pointer',
  },
};
