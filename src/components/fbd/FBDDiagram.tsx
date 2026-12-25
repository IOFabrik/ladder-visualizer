import { FBD_FONT_FAMILY } from './elements';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  buildFBDConnectorIndex,
  buildFBDSheetLayout,
  type FBDLayoutDiagnostic,
  type FBDSheetLayout,
} from '../../layout';
import type {
  LadderDiagramTheme,
  NormalizedFBDBody,
  NormalizedFBDDiagnostic,
} from '../../types';
import { mergeTheme } from '../../types';
import { FBDSheet } from './FBDSheet';
import { SvgViewport } from './SvgViewport';

export type FBDDiagramDiagnostic = NormalizedFBDDiagnostic | FBDLayoutDiagnostic;

export interface FBDDiagramProps {
  body: NormalizedFBDBody;
  /** Zero-based sheet to show initially, and to select when this prop changes. */
  sheetIndex?: number;
  /** Called whenever the active sheet changes through the sheet tabs. */
  onSheetIndexChange?: (sheetIndex: number) => void;
  width?: number | string;
  height?: number | string;
  className?: string;
  style?: CSSProperties;
  theme?: LadderDiagramTheme;
  /** Receives parser, connector, and selected-sheet layout diagnostics for the host warning log. */
  onDiagnostics?: (diagnostics: readonly FBDDiagramDiagnostic[]) => void;
}

interface FBDRenderState {
  layout?: FBDSheetLayout;
  connectorDiagnosticCount: number;
  connectorRelationshipCount: number;
  diagnostics: FBDDiagramDiagnostic[];
  failure?: FBDLayoutDiagnostic;
}

function failureMessage(error: unknown): string {
  return error instanceof Error && error.message.trim()
    ? error.message
    : 'Unexpected renderer failure.';
}

function failedRenderState(
  error: unknown,
  sheetIndex: number,
  bodyDiagnostics: NormalizedFBDDiagnostic[],
): FBDRenderState {
  const failure: FBDLayoutDiagnostic = {
    code: 'FBD_RENDER_SHEET_FAILURE',
    message: `Unable to render FBD sheet ${sheetIndex + 1}: ${failureMessage(error)}`,
    sheetIndex,
  };
  return {
    connectorDiagnosticCount: 0,
    connectorRelationshipCount: 0,
    diagnostics: [...bodyDiagnostics, failure],
    failure,
  };
}

function renderFailure(
  diagnostic: FBDLayoutDiagnostic,
  theme: Required<LadderDiagramTheme>,
): ReactNode {
  return (
    <div
      className="fbd-diagram-failed"
      style={{
        color: theme.boxTextColor,
        background: theme.bgPrimary,
        borderColor: theme.contactNCColor,
      }}
      data-render-failure={diagnostic.code}
      role="alert"
    >
      <strong style={{ color: theme.contactNCColor }}>
        <span aria-hidden="true">&#9888; </span>
        Unable to render FBD sheet
      </strong>
      <span style={{ color: theme.addressColor }}>{diagnostic.message}</span>
    </div>
  );
}

function boundedSheetIndex(sheetIndex: number | undefined, sheetCount: number): number {
  if (sheetCount === 0) return 0;
  if (!Number.isInteger(sheetIndex)) return 0;
  return Math.max(0, Math.min(sheetIndex ?? 0, sheetCount - 1));
}

/** Read-only viewer for one normalized Function Block Diagram sheet. */
export function FBDDiagram({
  body,
  sheetIndex = 0,
  onSheetIndexChange,
  width,
  height,
  className = '',
  style,
  theme: themeOverride,
  onDiagnostics,
}: FBDDiagramProps) {
  const requestedSheetIndex = boundedSheetIndex(sheetIndex, body.sheets.length);
  const [navigation, setNavigation] = useState(() => ({
    activeSheetIndex: requestedSheetIndex,
    requestedSheetIndex: sheetIndex,
    sheetCount: body.sheets.length,
  }));
  let activeSheetIndex = navigation.activeSheetIndex;
  const requestedSheetChanged = !Object.is(navigation.requestedSheetIndex, sheetIndex);
  if (
    requestedSheetChanged
    || navigation.sheetCount !== body.sheets.length
  ) {
    activeSheetIndex = boundedSheetIndex(
      requestedSheetChanged
        ? sheetIndex
        : navigation.activeSheetIndex,
      body.sheets.length,
    );
    setNavigation({
      activeSheetIndex,
      requestedSheetIndex: sheetIndex,
      sheetCount: body.sheets.length,
    });
  }
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const idPrefix = `fbd-${useId().replace(/:/g, '')}`;

  const selectSheet = (nextIndex: number, focus = false) => {
    const boundedIndex = boundedSheetIndex(nextIndex, body.sheets.length);
    setNavigation((current) => ({ ...current, activeSheetIndex: boundedIndex }));
    onSheetIndexChange?.(boundedIndex);
    if (focus) tabRefs.current[boundedIndex]?.focus();
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | undefined;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = (index + 1) % body.sheets.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = (index - 1 + body.sheets.length) % body.sheets.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = body.sheets.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    selectSheet(nextIndex, true);
  };

  const theme = useMemo(() => mergeTheme(themeOverride), [themeOverride]);
  const sheet = body.sheets[activeSheetIndex];
  const connectorState = useMemo<{
    connectorIndex?: ReturnType<typeof buildFBDConnectorIndex>;
    error?: unknown;
  }>(() => {
    try {
      return { connectorIndex: buildFBDConnectorIndex(body.sheets) };
    } catch (error) {
      return { error };
    }
  }, [body]);
  const stateCache = useMemo(() => new Map<number, FBDRenderState>(), [body]);
  const state = useMemo<FBDRenderState>(() => {
    const cached = stateCache.get(activeSheetIndex);
    if (cached) return cached;
    const bodyDiagnostics = body.diagnostics.filter(
      (diagnostic) => diagnostic.sheetIndex === undefined || diagnostic.sheetIndex === activeSheetIndex,
    );
    let nextState: FBDRenderState;
    if (!sheet) {
      nextState = {
        connectorDiagnosticCount: 0,
        connectorRelationshipCount: 0,
        diagnostics: bodyDiagnostics,
      };
    } else if (!connectorState.connectorIndex) {
      nextState = failedRenderState(connectorState.error, activeSheetIndex, bodyDiagnostics);
    } else {
      try {
        const layout = buildFBDSheetLayout(sheet);
        nextState = {
          layout,
          connectorDiagnosticCount: connectorState.connectorIndex.diagnostics.length,
          connectorRelationshipCount: connectorState.connectorIndex.relationships.length,
          diagnostics: [
            ...bodyDiagnostics,
            ...connectorState.connectorIndex.diagnostics,
            ...layout.diagnostics,
          ],
        };
      } catch (error) {
        nextState = failedRenderState(error, activeSheetIndex, bodyDiagnostics);
      }
    }
    stateCache.set(activeSheetIndex, nextState);
    return nextState;
  }, [activeSheetIndex, body.diagnostics, connectorState, sheet, stateCache]);

  useEffect(() => {
    onDiagnostics?.(state.diagnostics);
  }, [onDiagnostics, state.diagnostics]);

  if (!sheet) return null;
  const layout = state.layout;
  const activeTabId = `${idPrefix}-tab-${activeSheetIndex}`;
  const summaryId = `${idPrefix}-summary-${activeSheetIndex}`;
  const accessibleName = `Sheet ${activeSheetIndex + 1}`;
  const summary = layout
    ? `${layout.elements.length} elements and ${layout.connections.length} connections.`
    : 'Diagram unavailable.';
  const fallbackHeight = layout ? layout.bounds.height + 76 : 172;
  const fallbackWidth = layout?.bounds.width ?? 420;

  return (
    <div
      className={`fbd-diagram fbd-routine ${className}`.trim()}
      style={{
        width: width ?? fallbackWidth,
        height: height ?? fallbackHeight,
        fontFamily: FBD_FONT_FAMILY,
        background: theme.bgPrimary,
        '--fbd-background': theme.bgPrimary,
        '--fbd-border': theme.boxBorderColor,
        '--fbd-border-subtle': theme.borderColor,
        '--fbd-surface': theme.rungNumberBg,
        '--fbd-text': theme.boxTextColor,
        '--fbd-muted': theme.addressColor,
        '--fbd-focus': theme.powerRailColor,
        ...style,
      } as CSSProperties}
      data-sheet-number={sheet.number.value}
      data-layout-diagnostic-count={layout?.diagnostics.length ?? 0}
      data-connector-diagnostic-count={state.connectorDiagnosticCount}
      data-connector-relationship-count={state.connectorRelationshipCount}
      data-attachment-count={layout?.attachments.length ?? 0}
    >
      <div className="fbd-sheet-tabs" role="tablist" aria-label="Function block diagram sheets">
        {body.sheets.map((candidate, index) => {
          const tabId = `${idPrefix}-tab-${index}`;
          const panelId = `${idPrefix}-panel-${index}`;
          const selected = index === activeSheetIndex;
          return (
            <button
              key={`${candidate.number.value}-${index}`}
              ref={(element) => { tabRefs.current[index] = element; }}
              id={tabId}
              className="fbd-sheet-tab"
              type="button"
              role="tab"
              aria-controls={panelId}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectSheet(index)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              <span className="fbd-sheet-tab-number">Sheet {index + 1}</span>
            </button>
          );
        })}
      </div>
      {body.sheets.map((candidate, index) => {
        const panelId = `${idPrefix}-panel-${index}`;
        const tabId = `${idPrefix}-tab-${index}`;
        if (index !== activeSheetIndex) {
          return (
            <div
              key={`${candidate.number.value}-${index}`}
              id={panelId}
              role="tabpanel"
              aria-labelledby={tabId}
              hidden
            />
          );
        }
        return (
          <div
            key={`${candidate.number.value}-${index}`}
            id={panelId}
            className="fbd-sheet-panel"
            role="tabpanel"
            aria-labelledby={activeTabId}
            aria-describedby={summaryId}
            tabIndex={0}
          >
            <div id={summaryId} className="fbd-sheet-summary">
              <span>{accessibleName}. {summary}</span>
            </div>
            {!layout || state.failure ? (
              renderFailure(
                state.failure ?? {
                  code: 'FBD_RENDER_SHEET_FAILURE',
                  message: `Unable to render FBD sheet ${activeSheetIndex + 1}.`,
                  sheetIndex: activeSheetIndex,
                },
                theme,
              )
            ) : (
              <SvgViewport
                key={`${activeSheetIndex}-${sheet.number.value}-${Object.values(layout.bounds).join()}`}
                content={layout.elementBounds}
                bounds={layout.bounds}
                label={`Function block diagram: ${accessibleName}`}
              >
                <FBDSheet layout={layout} theme={theme} />
              </SvgViewport>
            )}
          </div>
        );
      })}
    </div>
  );
}
