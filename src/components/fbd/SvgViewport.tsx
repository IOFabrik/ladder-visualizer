import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { FBDPoint, FBDRect } from '../../layout/fbdLayoutTypes';
import { constrainView, fitView, MAX_ZOOM, MIN_ZOOM, wheelAction, zoomView, type View } from './viewport';

const GRID = 200;

/** Safari reports a trackpad pinch with these events, which no standard describes. */
interface GestureEvent extends UIEvent { scale: number; clientX: number; clientY: number }

function ControlButton({ label, disabled, onClick, children }: {
  label: string; disabled?: boolean; onClick: () => void; children: ReactNode;
}) {
  return (
    <button type="button" className="fbd-control" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <svg viewBox="0 0 12 12" aria-hidden="true">{children}</svg>
    </button>
  );
}

/** An SVG that shows `children` and can be moved and zoomed with mouse, trackpad, touch and buttons. */
export function SvgViewport({ content, bounds, label, children }: {
  /** Fit View shows this part of the sheet. */
  content: FBDRect;
  /** Moving stops one size of this area outside of it. */
  bounds: FBDRect;
  label: string;
  children: ReactNode;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const gridId = useId();
  const [view, setView] = useState<View>();
  const [dragging, setDragging] = useState(false);

  const size = () => svg.current!.getBoundingClientRect();
  const change = (next: (view: View) => View) =>
    setView(current => current && constrainView(next(current), bounds, size()));
  const zoomAtCenter = (factor: number) => {
    const { width, height } = size();
    change(current => zoomView(current, factor, { x: width / 2, y: height / 2 }));
  };
  const fit = () => {
    const { width, height } = size();
    if (width && height) setView(fitView(content, { width, height }));
    return !!width && !!height;
  };

  useEffect(() => {
    if (fit()) return undefined;
    // A hidden diagram has no size. Fit it when it appears.
    const observer = new ResizeObserver(() => { if (fit()) observer.disconnect(); });
    observer.observe(svg.current!);
    return () => observer.disconnect();
    // Each sheet mounts its own viewport. Later size changes keep the position.
  }, []);

  useEffect(() => {
    const element = svg.current!;
    const mac = navigator.userAgent.includes('Mac');
    const local = (event: { clientX: number; clientY: number }): FBDPoint => {
      const { left, top } = element.getBoundingClientRect();
      return { x: event.clientX - left, y: event.clientY - top };
    };
    const pointers = new Map<number, FBDPoint>();
    let pinchScale: number | undefined;

    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if (pinchScale !== undefined) return;
      const action = wheelAction(event, mac);
      const point = local(event);
      change(current => 'zoom' in action ? zoomView(current, action.zoom, point)
        : { ...current, x: current.x + action.x, y: current.y + action.y });
    };
    const down = (event: PointerEvent) => {
      // Ctrl and click opens the context menu on macOS, and the release of the button never arrives.
      if (event.button > 1 || event.ctrlKey || pointers.size === 2) return;
      element.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, local(event));
      setDragging(true);
    };
    const move = (event: PointerEvent) => {
      const before = pointers.get(event.pointerId);
      if (!before) return;
      const after = local(event);
      const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
      pointers.set(event.pointerId, after);
      if (!other) {
        change(current => ({ ...current, x: current.x + after.x - before.x, y: current.y + after.y - before.y }));
        return;
      }
      const distance = (point: FBDPoint) => Math.hypot(point.x - other.x, point.y - other.y) || 1;
      const middle = { x: (after.x + other.x) / 2, y: (after.y + other.y) / 2 };
      change(current => zoomView({
        ...current, x: current.x + (after.x - before.x) / 2, y: current.y + (after.y - before.y) / 2,
      }, distance(after) / distance(before), middle));
    };
    const up = (event: PointerEvent) => {
      if (pointers.delete(event.pointerId) && !pointers.size) setDragging(false);
    };
    const doubleClick = (event: MouseEvent) => {
      const point = local(event);
      change(current => zoomView(current, event.shiftKey ? 0.5 : 2, point));
    };
    // The middle button would start the scroll mode of the browser.
    const mouseDown = (event: MouseEvent) => { if (event.button === 1) event.preventDefault(); };
    const gesture = (event: Event) => {
      const { type, scale } = event as GestureEvent;
      event.preventDefault();
      const factor = scale / (pinchScale ?? 1), point = local(event as GestureEvent);
      pinchScale = type === 'gestureend' ? undefined : scale;
      if (type === 'gesturechange' && !pointers.size) change(current => zoomView(current, factor, point));
    };

    // React would register wheel as passive, and the page would scroll as well.
    const listeners: [string, (event: never) => void][] = [
      ['wheel', wheel], ['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up],
      ['dblclick', doubleClick], ['mousedown', mouseDown],
      ['gesturestart', gesture], ['gesturechange', gesture], ['gestureend', gesture],
    ];
    for (const [type, listener] of listeners) element.addEventListener(type, listener as EventListener, { passive: false });
    return () => {
      for (const [type, listener] of listeners) element.removeEventListener(type, listener as EventListener);
    };
  }, [bounds]);

  const { x, y, zoom } = view ?? { x: 0, y: 0, zoom: 1 };
  const gap = GRID * zoom;
  return (
    <div className="fbd-viewport" role="group" aria-label={label}>
      <svg ref={svg} className={`fbd-sheet${dragging ? ' dragging' : ''}`}>
        <pattern id={gridId} className="fbd-grid" x={x % gap - gap / 2} y={y % gap - gap / 2} width={gap} height={gap}
          patternUnits="userSpaceOnUse">
          <path d={`M${gap / 2} 0 V${gap} M0 ${gap / 2} H${gap}`} />
        </pattern>
        <rect width="100%" height="100%" fill={`url(#${gridId})`} />
        <g className="fbd-sheet-content" transform={`translate(${x} ${y}) scale(${zoom})`} visibility={view ? undefined : 'hidden'}>
          {children}
        </g>
      </svg>
      <div className="fbd-controls">
        <ControlButton label="Zoom In" disabled={zoom >= MAX_ZOOM} onClick={() => zoomAtCenter(1.2)}>
          <path d="M6 0 V12 M0 6 H12" />
        </ControlButton>
        <ControlButton label="Zoom Out" disabled={zoom <= MIN_ZOOM} onClick={() => zoomAtCenter(1 / 1.2)}>
          <path d="M0 6 H12" />
        </ControlButton>
        <ControlButton label="Fit View" onClick={fit}>
          <path d="M1 4 V1 H4 M8 1 H11 V4 M11 8 V11 H8 M4 11 H1 V8" />
        </ControlButton>
      </div>
    </div>
  );
}
