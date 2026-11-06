// @vitest-environment jsdom
import React, { act, useLayoutEffect } from 'react';
import { Blob as NodeBlob } from 'node:buffer';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SourceFileComparison } from '../../demo/SourceFileComparison';
import type { ExplodedPreviewRevision, PreviewFileEvidence, PreviewFilePair } from '../../src';

const encode = (text: string) => new TextEncoder().encode(text);
const path = 'RSLogix5000Content/Programs/P/Routines/Logic.xml';
const pair = (filePath = path, previous: PreviewFileEvidence = { state: 'captured', sizeBytes: 999 },
  current: PreviewFileEvidence = { state: 'captured', sizeBytes: 888 }): PreviewFilePair => ({ path: filePath, previous, current });
function revision(bytes?: Uint8Array) {
  const readRaw = vi.fn((_path: string) => bytes && new Uint8Array(bytes));
  return { value: { readRaw } as unknown as ExplodedPreviewRevision, readRaw };
}
let container: HTMLDivElement, root: Root | undefined;
let nextURL = 0;
const createURL = vi.fn((_blob: Blob) => `blob:original-${++nextURL}`);
const revokeURL = vi.fn();
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('Blob', NodeBlob);
  vi.stubGlobal('URL', { createObjectURL: createURL, revokeObjectURL: revokeURL });
  nextURL = 0; createURL.mockClear(); revokeURL.mockClear();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});
afterEach(() => {
  act(() => root?.unmount()); root = undefined; container.remove();
  vi.restoreAllMocks(); vi.unstubAllGlobals();
});
const side = (name: 'Previous' | 'Current') => container.querySelector<HTMLElement>(`section[aria-label="${name} original"]`)!;
const download = (name: 'previous' | 'current') => container.querySelector<HTMLButtonElement>(`button[aria-label="Download ${name} original"]`)!;

describe('original file comparison', () => {
  it('shows exact side-owned original text and actual physical facts without eager downloads or repeat reads', () => {
    const oldText = '\uFEFF<Routine>\r\nXIC(A);\r\n</Routine>', newText = '<Routine>\nXIO(A);\r</Routine>';
    const previous = revision(encode(oldText)), current = revision(encode(newText));
    const props = { file: pair(), previous: previous.value, current: current.value };
    act(() => root!.render(<SourceFileComparison {...props} />));
    expect(container.querySelector('section[aria-label="Original file comparison"]')).not.toBeNull();
    expect(container.querySelector('h3')?.textContent).toBe(path);
    expect(side('Previous').querySelector('pre')?.textContent).toBe(oldText);
    expect(side('Current').querySelector('pre')?.textContent).toBe(newText);
    expect(side('Previous').textContent).toContain(`${encode(oldText).byteLength} bytes`);
    expect(side('Previous').textContent).toContain('UTF-8 BOM present');
    expect(side('Previous').textContent).toContain('CRLF: 2');
    expect(side('Current').textContent).toContain('UTF-8 BOM absent');
    expect(side('Current').textContent).toContain('LF: 1');
    expect(side('Current').textContent).toContain('lone CR: 1');
    expect(createURL).not.toHaveBeenCalled();
    expect(previous.readRaw).toHaveBeenCalledExactlyOnceWith(path);
    expect(current.readRaw).toHaveBeenCalledExactlyOnceWith(path);
    act(() => root!.render(<SourceFileComparison {...props} file={{ ...props.file }} />));
    expect(previous.readRaw).toHaveBeenCalledTimes(1);
    expect(current.readRaw).toHaveBeenCalledTimes(1);
  });

  it('keeps captured empty files distinct from unavailable captured originals', () => {
    const previous = revision(new Uint8Array()), current = revision();
    act(() => root!.render(<SourceFileComparison file={pair()} previous={previous.value} current={current.value} />));
    expect(side('Previous').textContent).toContain('Captured empty file (0 bytes).');
    expect(side('Previous').querySelector('pre')?.textContent).toBe('');
    expect(download('previous').disabled).toBe(false);
    expect(side('Current').textContent).toContain('Original bytes are unavailable.');
    expect(side('Current').querySelector('pre')).toBeNull();
    expect(download('current').disabled).toBe(true);
    expect(side('Current').textContent).not.toContain('Captured empty file');
  });

  it.each([
    ['absent', 'Confirmed absent from this revision.'],
    ['missing', 'Expected file missing.'],
    ['unreadable', 'Unreadable file.'],
    ['unknown', 'Unknown membership in this revision.'],
  ] as const)('keeps %s evidence distinct and retains the healthy original', (state, copy) => {
    const previous = revision(), current = revision(encode('healthy original'));
    act(() => root!.render(<SourceFileComparison file={pair(path, { state })} previous={previous.value} current={current.value} />));
    expect(side('Previous').textContent).toContain(copy);
    expect(side('Previous').querySelector('pre')).toBeNull();
    expect(download('previous').disabled).toBe(true);
    expect(previous.readRaw).not.toHaveBeenCalled();
    expect(side('Current').querySelector('pre')?.textContent).toBe('healthy original');
    expect(current.readRaw).toHaveBeenCalledExactlyOnceWith(path);
  });

  it('shows bounded explicit invalid-UTF8 evidence and downloads every original byte', async () => {
    const bytes = new Uint8Array(300).fill(0x61); bytes[0] = 0xff;
    const previous = revision(bytes);
    act(() => root!.render(<SourceFileComparison file={pair(path, { state: 'captured', sizeBytes: 1 }, { state: 'unknown' })} previous={previous.value} />));
    expect(side('Previous').textContent).toContain('Invalid UTF-8');
    expect(side('Previous').textContent).toContain('first 256 of 300 bytes');
    expect(side('Previous').querySelector('pre')?.textContent).toBe('ff' + ' 61'.repeat(255));
    expect(container.textContent).not.toContain('\ufffd');
    expect(createURL).not.toHaveBeenCalled();
    act(() => download('previous').click());
    expect(createURL).toHaveBeenCalledTimes(1);
    const blob = createURL.mock.calls[0][0] as unknown as NodeBlob;
    expect(blob.size).toBe(300);
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(bytes);
    const anchor = vi.mocked(HTMLAnchorElement.prototype.click).mock.instances[0] as HTMLAnchorElement;
    expect(anchor.download).toBe('Logic.xml');
    expect(anchor.href).toBe('blob:original-1');
  });

  it('reuses download URLs lazily and revokes only their selected revision/path on replacement and unmount', () => {
    const previous = revision(encode('old')), current = revision(encode('new'));
    act(() => root!.render(<SourceFileComparison file={pair()} previous={previous.value} current={current.value} />));
    act(() => { download('previous').click(); download('previous').click(); download('current').click(); });
    expect(createURL).toHaveBeenCalledTimes(2);
    expect(revokeURL).not.toHaveBeenCalled();
    act(() => root!.render(<SourceFileComparison file={pair('other.xml')} previous={previous.value} current={current.value} />));
    expect(revokeURL.mock.calls.flat()).toEqual(['blob:original-1', 'blob:original-2']);
    expect(createURL).toHaveBeenCalledTimes(2);
    act(() => download('previous').click());
    const replacement = revision(encode('replacement'));
    act(() => root!.render(<SourceFileComparison file={pair('other.xml')} previous={previous.value} current={replacement.value} />));
    expect(revokeURL).toHaveBeenCalledTimes(2);
    expect(previous.readRaw).toHaveBeenCalledTimes(2);
    expect(replacement.readRaw).toHaveBeenCalledExactlyOnceWith('other.xml');
    act(() => root!.unmount()); root = undefined;
    expect(revokeURL.mock.calls.flat()).toEqual(['blob:original-1', 'blob:original-2', 'blob:original-3']);
  });

  it('downloads the newly selected bytes before the previous selection passive cleanup', async () => {
    const originals: Record<string, Uint8Array> = { 'old.xml': encode('old captured bytes'), 'new.xml': encode('new captured bytes') };
    const previous = { readRaw: vi.fn((filePath: string) => new Uint8Array(originals[filePath])) } as unknown as ExplodedPreviewRevision;
    function Parent({ filePath }: { filePath: string }) {
      useLayoutEffect(() => {
        if (filePath === 'new.xml') download('previous').click();
      }, [filePath]);
      return <SourceFileComparison file={pair(filePath, { state: 'captured', sizeBytes: 1 }, { state: 'absent' })} previous={previous} />;
    }
    act(() => root!.render(<Parent filePath="old.xml" />));
    act(() => download('previous').click());
    act(() => root!.render(<Parent filePath="new.xml" />));
    const anchors = vi.mocked(HTMLAnchorElement.prototype.click).mock.instances as HTMLAnchorElement[];
    expect(anchors).toHaveLength(2);
    const downloaded = anchors.map(anchor => {
      const index = createURL.mock.results.findIndex(result => result.value === anchor.href);
      return createURL.mock.calls[index][0] as unknown as NodeBlob;
    });
    expect(Array.from(new Uint8Array(await downloaded[0].arrayBuffer()))).toEqual(Array.from(originals['old.xml']));
    expect(Array.from(new Uint8Array(await downloaded[1].arrayBuffer()))).toEqual(Array.from(originals['new.xml']));
    expect(createURL).toHaveBeenCalledTimes(2);
    expect(revokeURL.mock.calls.flat()).toEqual(['blob:original-1']);
    act(() => root!.unmount()); root = undefined;
    expect(revokeURL.mock.calls.flat()).toEqual(['blob:original-1', 'blob:original-2']);
  });

  it('does not present an unselected revision as an empty file', () => {
    act(() => root!.render(<SourceFileComparison file={pair()} />));
    expect(side('Previous').textContent).toContain('Original bytes are unavailable.');
    expect(side('Current').textContent).toContain('Original bytes are unavailable.');
    expect(container.querySelector('pre')).toBeNull();
    expect(download('previous').disabled).toBe(true);
    expect(download('current').disabled).toBe(true);
  });
});
