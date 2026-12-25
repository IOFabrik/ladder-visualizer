export interface ContactSymbolProps {
  mnemonic: 'XIC' | 'XIO' | string;
  color: string;
}

/** Normally open (XIC) or normally closed (XIO) contact. */
export function ContactSymbol({ mnemonic, color }: ContactSymbolProps) {
  if (mnemonic === 'XIO') {
    // XIO (Normally Closed Contact) symbol: ─┤/├─
    return (
      <g className="contact contact-xio">
        <line x1="0" y1="10" x2="8" y2="10" stroke={color} strokeWidth={1.5} />
        <line x1="8" y1="2" x2="8" y2="18" stroke={color} strokeWidth={1.5} />
        <line x1="10" y1="18" x2="20" y2="2" stroke={color} strokeWidth={1.5} />
        <line x1="22" y1="2" x2="22" y2="18" stroke={color} strokeWidth={1.5} />
        <line x1="22" y1="10" x2="30" y2="10" stroke={color} strokeWidth={1.5} />
      </g>
    );
  }

  // XIC (Normally Open Contact) symbol: ─┤ ├─ (default)
  return (
    <g className="contact contact-xic">
      <line x1="0" y1="10" x2="8" y2="10" stroke={color} strokeWidth={1.5} />
      <line x1="8" y1="2" x2="8" y2="18" stroke={color} strokeWidth={1.5} />
      <line x1="22" y1="2" x2="22" y2="18" stroke={color} strokeWidth={1.5} />
      <line x1="22" y1="10" x2="30" y2="10" stroke={color} strokeWidth={1.5} />
    </g>
  );
}
