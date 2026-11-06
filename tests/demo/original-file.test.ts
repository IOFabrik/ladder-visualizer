import { describe, expect, it } from 'vitest';
import { inspectOriginalFile } from '../../demo/original-file';

const encode = (text: string) => new TextEncoder().encode(text);

describe('original file byte inspection', () => {
  it('retains UTF-8 BOM and exact physical text while counting distinct line endings', () => {
    const text = '\uFEFFA\r\nB\nC\rD\r\n';
    const bytes = encode(text), original = new Uint8Array(bytes);
    expect(inspectOriginalFile(bytes)).toEqual({ kind: 'text', byteLength: bytes.byteLength,
      utf8Bom: true, crlf: 2, lf: 1, loneCr: 1, text });
    expect(bytes).toEqual(original);
  });

  it('distinguishes a captured empty text file from unavailable bytes', () => {
    expect(inspectOriginalFile(new Uint8Array())).toEqual({ kind: 'text', byteLength: 0,
      utf8Bom: false, crlf: 0, lf: 0, loneCr: 0, text: '' });
  });

  it('counts adjacent CR and LF patterns without double-counting CRLF', () => {
    expect(inspectOriginalFile(encode('\r\r\n\n\r'))).toMatchObject({ crlf: 1, lf: 1, loneCr: 2 });
  });

  it('uses only the selected byte view, with actual UTF-8 byte size rather than character count', () => {
    const bytes = encode('outside\uFEFFé😀\r\noutside');
    const view = bytes.subarray(7, bytes.byteLength - 7);
    expect(inspectOriginalFile(view)).toEqual({ kind: 'text', byteLength: 11,
      utf8Bom: true, crlf: 1, lf: 0, loneCr: 0, text: '\uFEFFé😀\r\n' });
  });

  it.each([{ values: [0xff] }, { values: [0xc0, 0xaf] }, { values: [0x80] }, { values: [0xef, 0xbb] }])('reports invalid UTF-8 bytes $values without replacement text', ({ values }) => {
    const bytes = new Uint8Array(values);
    const result = inspectOriginalFile(bytes);
    expect(result).toEqual({ kind: 'hex', byteLength: bytes.byteLength, utf8Bom: false,
      crlf: 0, lf: 0, loneCr: 0, shownBytes: bytes.byteLength,
      hex: values.map(byte => byte.toString(16).padStart(2, '0')).join(' ') });
    expect(JSON.stringify(result)).not.toContain('\ufffd');
    expect(result).not.toHaveProperty('text');
  });

  it('bounds an invalid-file hex preview to 256 bytes while counting the complete original', () => {
    const bytes = new Uint8Array(8192).fill(10);
    bytes[0] = 0xff;
    const result = inspectOriginalFile(bytes);
    expect(result).toMatchObject({ kind: 'hex', byteLength: 8192, crlf: 0, lf: 8191, loneCr: 0, shownBytes: 256 });
    if (result.kind !== 'hex') throw new Error('Expected bounded hexadecimal evidence');
    expect(result.hex).toBe('ff' + ' 0a'.repeat(255));
  });
});
