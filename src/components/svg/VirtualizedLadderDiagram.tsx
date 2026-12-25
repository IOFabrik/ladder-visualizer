import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { InstructionContext, LadderDiagramTheme, NormalizedRoutine, NormalizedRung } from '../../types';
import { mergeTheme } from '../../types';
import { buildRungModel, measureRung, placeRung, RUNG_NUMBER_WIDTH, type RungLayout } from '../../layout/rungLayout';
import { RungDrawing } from './RungDrawing';

const SCROLL_STEP = 150;
const NO_RUNGS: NormalizedRung[] = [];

/** Scroll a rung that is wider than the diagram, by dragging it or with a button at each hidden end. */
function useHorizontalScroll(overflows: boolean, width: number, visibleWidth: number) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number }>();
  const [hidden, setHidden] = useState({ left: false, right: false });
  const update = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    const left = element.scrollLeft > 5;
    const right = element.scrollLeft < element.scrollWidth - element.clientWidth - 5;
    setHidden(previous => previous.left === left && previous.right === right ? previous : { left, right });
  }, []);
  useEffect(update, [update, width, visibleWidth]);
  return {
    hidden,
    scrollBy: (left: number) => ref.current?.scrollBy({ left, behavior: 'smooth' }),
    props: {
      ref,
      onScroll: update,
      onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
        // Touch already scrolls the element.
        if (!overflows || event.button !== 0 || event.pointerType === 'touch') return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft };
      },
      onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
        if (drag.current) event.currentTarget.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
      },
      onLostPointerCapture: () => { drag.current = undefined; },
    },
  };
}

interface RungRowProps {
  rung: NormalizedRung;
  index: number;
  top: number;
  layout: RungLayout;
  availableWidth: number;
  theme: Required<LadderDiagramTheme>;
  onRungSelect?: (rung: NormalizedRung, rungIndex: number) => void;
}

const RungRow = memo(function RungRow({ rung, index, top, layout, availableWidth, theme, onRungSelect }: RungRowProps) {
  // Programmatic rungs can lack a usable number.
  const label = Number.isFinite(rung.number) ? rung.number : index;
  const { width, height } = layout;
  const overflows = width > availableWidth;
  const scroll = useHorizontalScroll(overflows, width, availableWidth);
  return (
    <div className="rung" data-rung-index={index}
      style={{ top, height, background: index % 2 === 0 ? theme.rowEvenBg : theme.rowOddBg }}>
      <div className="rung-number" style={{
        width: RUNG_NUMBER_WIDTH, color: theme.rungNumberColor, background: theme.rungNumberBg, borderColor: theme.borderColor,
      }}>
        {onRungSelect
          ? <button type="button" aria-label={`Select rung ${label}`} onClick={() => onRungSelect(rung, index)}>{label}</button>
          : label}
      </div>
      <div className={`rung-scroll-container${overflows ? ' overflows' : ''}`} {...scroll.props}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <RungDrawing layout={layout} theme={theme} />
        </svg>
      </div>
      {overflows && (['left', 'right'] as const).map(side => scroll.hidden[side] && (
        <button key={side} type="button" className={`rung-scroll-button ${side}`} aria-label={`Scroll rung ${label} ${side}`}
          style={{ color: theme.labelColor, ...(side === 'left' && { left: RUNG_NUMBER_WIDTH }) }}
          onClick={() => scroll.scrollBy(side === 'left' ? -SCROLL_STEP : SCROLL_STEP)}>
          <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
            <path d={side === 'left' ? 'M10 12L6 8L10 4' : 'M6 4L10 8L6 12'} />
          </svg>
        </button>
      ))}
    </div>
  );
});

export interface VirtualizedLadderDiagramProps {
  /** Parsed routine to display */
  routine?: NormalizedRoutine;
  /** Array of rungs to display (alternative to routine prop) */
  rungs?: NormalizedRung[];
  width?: number;
  height?: number;
  className?: string;
  style?: CSSProperties;
  /** Number of rungs to render above/below visible area */
  overscan?: number;
  /** Colors to override. The other colors come from the variables in styles/variables.css. */
  theme?: LadderDiagramTheme;
  /** Instruction metadata returned by the parser for controller-specific AOIs */
  instructionContext?: InstructionContext;
  /** Select an original rung from its accessible number cell, including empty rungs. */
  onRungSelect?: (rung: NormalizedRung, rungIndex: number) => void;
}

/** A ladder routine. Only the rungs in view are in the page. */
export function VirtualizedLadderDiagram({
  routine, rungs = routine?.rungs ?? NO_RUNGS, width: widthProp, height: heightProp, className = '', style,
  overscan = 3, theme: themeProp, instructionContext, onRungSelect,
}: VirtualizedLadderDiagramProps) {
  const theme = useMemo(() => mergeTheme(themeProp), [themeProp]);
  const container = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [size, setSize] = useState({ width: 800, height: 600 });
  useEffect(() => {
    const element = container.current!;
    const measure = () => setSize(previous => ({
      width: element.clientWidth || previous.width, height: element.clientHeight || previous.height,
    }));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const width = widthProp || size.width, height = heightProp || size.height;
  const availableWidth = width - RUNG_NUMBER_WIDTH;

  const measured = useMemo(() => rungs.map(rung => measureRung(buildRungModel(rung), instructionContext)),
    [rungs, instructionContext]);
  const { rows, totalHeight } = useMemo(() => {
    let totalHeight = 0;
    const rows = measured.map(rung => {
      const layout = placeRung(rung, availableWidth), top = totalHeight;
      totalHeight += layout.height;
      return { layout, top };
    });
    return { rows, totalHeight };
  }, [measured, availableWidth]);

  let first = 0;
  while (first < rows.length - 1 && rows[first + 1].top < scrollTop) first += 1;
  let end = first;
  while (end < rows.length && rows[end].top <= scrollTop + height) end += 1;
  first = Math.max(0, first - overscan);

  return (
    <div ref={container} className={`ladder-diagram-container ${className}`}
      style={{ background: theme.bgPrimary, fontFamily: 'var(--lv-font-family)', ...style }}
      onScroll={event => setScrollTop(event.currentTarget.scrollTop)}>
      {rungs.length === 0 ? <p style={{ color: theme.textMuted }}>No rungs to display</p> : (
        <div style={{ position: 'relative', width, height: totalHeight }}>
          {rows.slice(first, end + overscan).map(({ layout, top }, offset) => (
            <RungRow key={first + offset} rung={rungs[first + offset]} index={first + offset} top={top} layout={layout}
              availableWidth={availableWidth} theme={theme} onRungSelect={onRungSelect} />
          ))}
        </div>
      )}
    </div>
  );
}
