interface OriginalFileFacts {
  byteLength: number;
  utf8Bom: boolean;
  crlf: number;
  lf: number;
  loneCr: number;
}
export type OriginalFileView = OriginalFileFacts & (
  | { kind: 'text'; text: string }
  | { kind: 'hex'; hex: string; shownBytes: number }
);

/** Inspect original bytes without normalizing their text or allocating line arrays. */
export function inspectOriginalFile(bytes: Uint8Array): OriginalFileView {
  let crlf = 0, lf = 0, loneCr = 0;
  for (let index = 0; index < bytes.byteLength; index++) {
    if (bytes[index] === 13) {
      if (bytes[index + 1] === 10) crlf++;
      else loneCr++;
    } else if (bytes[index] === 10 && bytes[index - 1] !== 13) lf++;
  }
  const facts = { byteLength: bytes.byteLength, crlf, lf, loneCr,
    utf8Bom: bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf };
  try {
    return { ...facts, kind: 'text', text: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes) };
  } catch {
    const shownBytes = Math.min(bytes.byteLength, 256);
    let hex = '';
    for (let index = 0; index < shownBytes; index++) {
      hex += (index ? ' ' : '') + bytes[index].toString(16).padStart(2, '0');
    }
    return { ...facts, kind: 'hex', hex, shownBytes };
  }
}
