/** Coil symbol dimensions */
const COIL_CENTER_Y = 10;

export interface CoilSymbolProps {
  mnemonic: 'OTE' | 'OTL' | 'OTU' | string;
  color: string;
}

/** Studio 5000 parentheses coil. OTL and OTU show their letter inside. */
export function CoilSymbol({ mnemonic, color }: CoilSymbolProps) {
  const centerX = 15;
  const centerY = COIL_CENTER_Y;
  const arcHeight = 8;

  // Left arc: curved line like (
  const leftArcX = centerX - 5;
  // Right arc: curved line like )
  const rightArcX = centerX + 5;

  // Get inner text for latch/unlatch coils
  let innerText: string | undefined;
  if (mnemonic === 'OTL') innerText = 'L';
  if (mnemonic === 'OTU') innerText = 'U';

  return (
    <g className={`coil coil-${mnemonic.toLowerCase()}`}>
      {/* Left wire */}
      <line x1="0" y1={centerY} x2="6" y2={centerY} stroke={color} strokeWidth={1.5} />
      
      {/* Left arc ( */}
      <path
        d={`M ${leftArcX} ${centerY - arcHeight} Q ${leftArcX - 5} ${centerY} ${leftArcX} ${centerY + arcHeight}`}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
      />
      
      {/* Right arc ) */}
      <path
        d={`M ${rightArcX} ${centerY - arcHeight} Q ${rightArcX + 5} ${centerY} ${rightArcX} ${centerY + arcHeight}`}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
      />
      
      {/* Inner text for OTL/OTU */}
      {innerText && (
        <text
          x={centerX}
          y={centerY + 3}
          textAnchor="middle"
          fontSize="8"
          fontWeight="bold"
          fill={color}
        >
          {innerText}
        </text>
      )}
      
      {/* Right wire */}
      <line x1="24" y1={centerY} x2="30" y2={centerY} stroke={color} strokeWidth={1.5} />
    </g>
  );
}
