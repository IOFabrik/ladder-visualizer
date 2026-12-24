import { describe, expect, it } from 'vitest';
import { constrainView, fitView, wheelAction, zoomView } from '../../src/components/fbd/viewport';

const content = { x: 100, y: 50, width: 1000, height: 400 };
const size = { width: 540, height: 540 };
const wheel = (event: Partial<WheelEvent>) => ({
  deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, metaKey: false, shiftKey: false, ...event,
});

describe('function block viewport', () => {
  it('fits the content in the middle and limits the zoom', () => {
    const view = fitView(content, size);
    expect(view.zoom).toBeCloseTo(0.5);
    expect((100 + 500) * view.zoom + view.x).toBeCloseTo(270);
    expect((50 + 200) * view.zoom + view.y).toBeCloseTo(270);
    expect(fitView({ ...content, width: 10, height: 10 }, size).zoom).toBe(1.5);
    expect(fitView({ ...content, width: 100000 }, size).zoom).toBe(0.15);
  });

  it('zooms about a point and stops at the limits', () => {
    const view = { x: 20, y: 30, zoom: 1 };
    const zoomed = zoomView(view, 2, { x: 120, y: 80 });
    expect(zoomed).toEqual({ x: -80, y: -20, zoom: 2 });
    expect(zoomView(view, 100, { x: 0, y: 0 }).zoom).toBe(4);
    expect(zoomView(view, 0.001, { x: 0, y: 0 }).zoom).toBe(0.1);
  });

  it('stops one content size away from the content and centers content that is smaller than the page', () => {
    const near = { x: 0, y: 0, zoom: 1 };
    expect(constrainView(near, content, size)).toEqual(near);
    expect(constrainView({ x: 5000, y: 0, zoom: 1 }, content, size).x).toBe(900);
    expect(constrainView({ x: -5000, y: 0, zoom: 1 }, content, size).x).toBe(540 - 2100);
    const small = constrainView({ x: 77, y: -300, zoom: 0.1 }, content, size);
    expect(600 * 0.1 + small.x).toBeCloseTo(270);
    expect(250 * 0.1 + small.y).toBeCloseTo(270);
  });

  it('moves with the wheel, sideways with Shift, and zooms with Ctrl', () => {
    expect(wheelAction(wheel({ deltaX: 10, deltaY: 40 }), false)).toEqual({ x: -5, y: -20 });
    expect(wheelAction(wheel({ deltaY: 2, deltaMode: 1 }), false)).toMatchObject({ y: -20 });
    expect(wheelAction(wheel({ deltaY: 40, shiftKey: true }), false)).toEqual({ x: -20, y: 0 });
    expect(wheelAction(wheel({ deltaX: 40, shiftKey: true }), true)).toMatchObject({ x: -20 });
    expect(wheelAction(wheel({ deltaY: -100, ctrlKey: true }), false)).toEqual({ zoom: 2 ** 0.2 });
    expect(wheelAction(wheel({ deltaY: -10, ctrlKey: true }), true)).toEqual({ zoom: 2 ** 0.2 });
    expect(wheelAction(wheel({ deltaY: -100, metaKey: true }), true)).toEqual({ zoom: 2 ** 0.2 });
    expect(wheelAction(wheel({ deltaY: 40, metaKey: true }), false)).toMatchObject({ y: -20 });
  });
});
