import type { RLLDiagnostic } from '../../rll';

/** Local, accessible explanation of unresolved fields in an otherwise usable instruction. */
export function InstructionDiagnosticMarker({
  diagnostics,
  x,
  y,
  color = 'currentColor',
}: {
  diagnostics: readonly RLLDiagnostic[];
  x: number;
  y: number;
  color?: string;
}) {
  if (diagnostics.length === 0) return null;
  const explanation = diagnostics.map(({ message }) => message).join('\n');
  return (
    <g data-rll-diagnostic="true" role="img" aria-label={explanation}>
      <title>{explanation}</title>
      <circle cx={x} cy={y} r="4" fill="none" stroke={color} strokeWidth="0.8" />
      <text x={x} y={y + 2.5} textAnchor="middle" fontSize="7" fill={color}>?</text>
    </g>
  );
}
