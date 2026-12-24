import type { FBDPoint, FBDRect } from '../../layout/fbdLayoutTypes';

/** Position and scale of a sheet: a sheet point p is drawn at p * zoom + (x, y). */
export interface View { x: number; y: number; zoom: number }
interface Size { width: number; height: number }

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 4;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Show the whole content in the middle, with a small margin and without enlarging it much. */
export function fitView(content: FBDRect, size: Size): View {
  const available = (length: number) => length - 2 * Math.floor((length - length / 1.08) / 2);
  const zoom = clamp(Math.min(available(size.width) / content.width, available(size.height) / content.height), 0.15, 1.5);
  return {
    x: size.width / 2 - (content.x + content.width / 2) * zoom,
    y: size.height / 2 - (content.y + content.height / 2) * zoom,
    zoom,
  };
}

/** Keep the visible part inside the content and one content size around it. */
export function constrainView(view: View, content: FBDRect, size: Size): View {
  const axis = (offset: number, start: number, length: number, visible: number) => {
    const before = -offset / view.zoom - (start - length);
    const after = (visible - offset) / view.zoom - (start + 2 * length);
    const move = after > before ? (before + after) / 2 : Math.min(0, before) || Math.max(0, after);
    return offset + move * view.zoom;
  };
  return {
    x: axis(view.x, content.x, content.width, size.width),
    y: axis(view.y, content.y, content.height, size.height),
    zoom: view.zoom,
  };
}

/** Zoom while the sheet point under `point` stays where it is. */
export function zoomView(view: View, factor: number, point: FBDPoint): View {
  const zoom = clamp(view.zoom * factor, MIN_ZOOM, MAX_ZOOM);
  return {
    x: point.x - (point.x - view.x) * (zoom / view.zoom),
    y: point.y - (point.y - view.y) * (zoom / view.zoom),
    zoom,
  };
}

type Wheel = Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode' | 'ctrlKey' | 'metaKey' | 'shiftKey'>;

/** A wheel or trackpad event as a zoom factor or as a movement in pixels. A trackpad reports a pinch as Ctrl and wheel. */
export function wheelAction(event: Wheel, mac: boolean): { zoom: number } | { x: number; y: number } {
  if (event.ctrlKey || (mac && event.metaKey)) {
    const unit = event.deltaMode === 1 ? 0.05 : event.deltaMode ? 1 : 0.002;
    return { zoom: 2 ** (-event.deltaY * unit * (mac && event.ctrlKey ? 10 : 1)) };
  }
  const scale = -0.5 * (event.deltaMode === 1 ? 20 : 1);
  // macOS already turns Shift and wheel into a sideways movement.
  return event.shiftKey && !mac
    ? { x: event.deltaY * scale, y: 0 }
    : { x: event.deltaX * scale, y: event.deltaY * scale };
}
