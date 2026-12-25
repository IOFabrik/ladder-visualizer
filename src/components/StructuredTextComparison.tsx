import { useMemo, type CSSProperties } from 'react';
import { logicKey } from '../names';
import type { STLine } from '../types';
import { alignSequence, exactSequenceAnchors, type SequencePair } from '../diff/sequence-alignment';
import { highlightStructuredText, StructuredTextTokens } from './structured-text';

export interface StructuredTextComparisonProps {
  /** One reliably selected source body, in captured order with its original numbers. */
  previous?: readonly STLine[];
  /** Undefined means absent; an empty array is a captured empty source body. */
  current?: readonly STLine[];
  className?: string;
  style?: CSSProperties;
  fontSize?: number;
}

/** Lines that differ only in the case of names have the same key. A comment can span lines, so the text is read as a whole. */
function lineKeys(lines: readonly STLine[] = []): string[] {
  const keys = logicKey(lines.map(line => line.text).join('\n')).split('\n');
  return keys.length === lines.length ? keys : lines.map(line => logicKey(line.text));
}

function alignLines(oldKeys: readonly string[], newKeys: readonly string[]): SequencePair[] {
  const newKeySet = new Set(newKeys);
  const sharedLines = oldKeys.some(key => newKeySet.has(key));
  const anchors = sharedLines ? exactSequenceAnchors(oldKeys, newKeys) : [];
  const result: SequencePair[] = [];
  let oldStart = 0, newStart = 0;
  for (const anchor of [...anchors, { oldIndex: oldKeys.length, newIndex: newKeys.length }]) {
    const newSpanKeys = sharedLines ? new Set(newKeys.slice(newStart, anchor.newIndex)) : undefined;
    const sharedSpan = newSpanKeys && oldKeys.slice(oldStart, anchor.oldIndex).some(key => newSpanKeys.has(key));
    // Exact source lines anchor each span. Changed lines use the existing
    // bounded sequence alignment and retain each revision's original objects.
    result.push(...alignSequence(oldStart, anchor.oldIndex, newStart, anchor.newIndex,
      sharedSpan ? (oldIndex, newIndex) => oldKeys[oldIndex] === newKeys[newIndex] ? 0 : 1 : 1));
    if (anchor.oldIndex < oldKeys.length) result.push(anchor);
    oldStart = anchor.oldIndex + 1;
    newStart = anchor.newIndex + 1;
  }
  return result;
}

/** Highlight a reliably paired ST body. Availability and edit-variant selection belong to the caller. */
export function StructuredTextComparison({ previous, current, className, style, fontSize = 14 }: StructuredTextComparisonProps) {
  const oldLines = useMemo(() => highlightStructuredText(previous ?? []), [previous]);
  const newLines = useMemo(() => highlightStructuredText(current ?? []), [current]);
  const oldKeys = useMemo(() => lineKeys(previous), [previous]), newKeys = useMemo(() => lineKeys(current), [current]);
  const alignment = useMemo(() => alignLines(oldKeys, newKeys), [oldKeys, newKeys]);
  const state = (lines: readonly STLine[] | undefined) => lines === undefined ? 'Not present' : lines.length === 0 ? 'Empty Structured Text' : undefined;
  const cell = (line: typeof oldLines[number] | undefined, side: 'previous' | 'current') => <td data-side={side}>
    {line ? <div className="st-comparison-line">
      <span className="st-comparison-line-number" aria-label={`${side === 'previous' ? 'Previous' : 'Current'} line ${line.source.number}`}>{line.source.number}</span>
      <code className="st-comparison-code" data-line-number={line.source.number}><StructuredTextTokens spans={line.spans} /></code>
    </div> : <span className="st-comparison-gap" aria-label="No corresponding line" />}
  </td>;
  return <div className={['st-comparison', className].filter(Boolean).join(' ')} style={{ fontSize, ...style }} tabIndex={0}>
    <table className="st-comparison-table" aria-label="Structured Text comparison">
      <thead><tr>
        <th scope="col">Previous version{state(previous) && <span className="st-comparison-state">{state(previous)}</span>}</th>
        <th scope="col">Current version{state(current) && <span className="st-comparison-state">{state(current)}</span>}</th>
      </tr></thead>
      <tbody>{alignment.map((pair, index) => {
        const oldLine = pair.oldIndex === undefined ? undefined : oldLines[pair.oldIndex];
        const newLine = pair.newIndex === undefined ? undefined : newLines[pair.newIndex];
        const change = oldLine && newLine ? oldLine.source.text === newLine.source.text || oldKeys[pair.oldIndex!] === newKeys[pair.newIndex!] ? 'unchanged' : 'modified'
          : oldLine ? 'removed' : 'added';
        return <tr key={index} data-change={change}>{cell(oldLine, 'previous')}{cell(newLine, 'current')}</tr>;
      })}</tbody>
    </table>
  </div>;
}
