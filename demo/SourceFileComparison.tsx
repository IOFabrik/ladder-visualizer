import { useEffect, useMemo } from 'react';
import type { ExplodedPreviewRevision, PreviewFileEvidence, PreviewFilePair } from '../src';
import { inspectOriginalFile } from './original-file';

export interface SourceFileComparisonProps {
  file: PreviewFilePair;
  previous?: ExplodedPreviewRevision;
  current?: ExplodedPreviewRevision;
}

const unavailableCopy = {
  absent: 'Confirmed absent from this revision.',
  missing: 'Expected file missing.',
  unreadable: 'Unreadable file.',
  unknown: 'Unknown membership in this revision.',
  captured: 'Original bytes are unavailable.',
};

function OriginalSide({ side, path, evidence, revision }: {
  side: 'previous' | 'current'; path: string; evidence: PreviewFileEvidence; revision?: ExplodedPreviewRevision;
}) {
  const label = side === 'previous' ? 'Previous original' : 'Current original';
  const bytes = useMemo(() => evidence.state === 'captured' ? revision?.readRaw(path) : undefined,
    [revision, path, evidence.state]);
  const view = useMemo(() => bytes === undefined ? undefined : inspectOriginalFile(bytes), [bytes]);
  const downloadCache = useMemo<{ url?: string }>(() => ({}), [bytes]);
  useEffect(() => () => {
    if (downloadCache.url) URL.revokeObjectURL(downloadCache.url);
    downloadCache.url = undefined;
  }, [downloadCache]);
  const download = () => {
    if (bytes === undefined) return;
    downloadCache.url ??= URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/octet-stream' }));
    const link = document.createElement('a');
    link.href = downloadCache.url;
    link.download = path.slice(path.lastIndexOf('/') + 1);
    document.body.append(link); link.click(); link.remove();
  };
  return <section aria-label={label} style={{ flex: 1, minWidth: 0 }}>
    <h4>{label}</h4>
    {view ? <>
      <p>{view.byteLength} bytes; UTF-8 BOM {view.utf8Bom ? 'present' : 'absent'}; CRLF: {view.crlf}; LF: {view.lf}; lone CR: {view.loneCr}</p>
      {view.byteLength === 0 && <p>Captured empty file (0 bytes).</p>}
      {view.kind === 'hex' && <p>Invalid UTF-8. Showing first {view.shownBytes} of {view.byteLength} bytes as hexadecimal.</p>}
      <pre aria-label={`${label} ${view.kind === 'text' ? 'text' : 'hex'}`}
        style={{ whiteSpace: 'pre', overflow: 'auto', maxHeight: 400 }}><code>{view.kind === 'text' ? view.text : view.hex}</code></pre>
    </> : <p>{unavailableCopy[evidence.state]}</p>}
    <button type="button" aria-label={`Download ${side} original`} disabled={bytes === undefined} onClick={download}>Download {side} original</button>
  </section>;
}

/** Show each selected revision's captured original, independently of typed availability. */
export function SourceFileComparison({ file, previous, current }: SourceFileComparisonProps) {
  return <section aria-label="Original file comparison">
    <h3>{file.path}</h3>
    <div style={{ display: 'flex', gap: 16 }}>
      <OriginalSide side="previous" path={file.path} evidence={file.previous} revision={previous} />
      <OriginalSide side="current" path={file.path} evidence={file.current} revision={current} />
    </div>
  </section>;
}
