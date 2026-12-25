/** Explicit catalog numbers avoid qualifying older similarly named processors. */
const families: Readonly<Record<string, readonly string[]>> = {
  // Rockwell 1769-TD005O-EN-P (November 2023), Catalog Numbers, printed page 2.
  // https://literature.rockwellautomation.com/idc/groups/literature/documents/td/1769-td005_-en-p.pdf
  'compactlogix-5370': [
    '1769-L16ER-BB1B', '1769-L18ER-BB1B', '1769-L18ERM-BB1B', '1769-L18ERM-BB1BK',
    '1769-L19ER-BB1B', '1769-L19ER-BB1BK', '1769-L24ER-QB1B', '1769-L24ER-QBFC1B',
    '1769-L24ER-QBFC1BK', '1769-L27ERM-QBFC1B', '1769-L30ER', '1769-L30ER-NSE',
    '1769-L30ERK', '1769-L30ERM', '1769-L30ERMK', '1769-L33ER', '1769-L33ERK',
    '1769-L33ERM', '1769-L33ERMK', '1769-L36ERM', '1769-L37ERM', '1769-L37ERMK',
    '1769-L38ERM', '1769-L38ERMK',
  ],
  'compact-guardlogix-5370': [
    '1769-L30ERMS', '1769-L33ERMS', '1769-L33ERMSK', '1769-L36ERMS',
    '1769-L37ERMS', '1769-L37ERMSK', '1769-L38ERMS', '1769-L38ERMSK',
  ],
  // Rockwell 5069-TD002O-EN-P (November 2023), Catalog Numbers, printed page 2.
  // https://literature.rockwellautomation.com/idc/groups/literature/documents/td/5069-td002_-en-p.pdf
  'compactlogix-5380': [
    '5069-L306ER', '5069-L306ERM', '5069-L310ER', '5069-L310ERM', '5069-L310ER-NSE',
    '5069-L320ER', '5069-L320ERM', '5069-L320ERP', '5069-L330ER', '5069-L330ERM',
    '5069-L340ER', '5069-L340ERM', '5069-L340ERP', '5069-L350ERM', '5069-L380ERM',
    '5069-L3100ERM', '5069-L310ERMK', '5069-L320ERMK', '5069-L330ERMK', '5069-L350ERMK',
  ],
  'compact-guardlogix-5380': [
    '5069-L306ERS2', '5069-L306ERMS2', '5069-L310ERS2', '5069-L310ERMS2',
    '5069-L320ERS2', '5069-L320ERMS2', '5069-L330ERS2', '5069-L330ERMS2',
    '5069-L340ERS2', '5069-L340ERMS2', '5069-L350ERS2', '5069-L350ERMS2',
    '5069-L380ERS2', '5069-L380ERMS2', '5069-L3100ERS2', '5069-L3100ERMS2',
    '5069-L310ERS2K', '5069-L310ERMS2K', '5069-L320ERS2K', '5069-L320ERMS2K',
    '5069-L330ERS2K', '5069-L330ERMS2K', '5069-L350ERS2K', '5069-L350ERMS2K',
    '5069-L306ERMS3', '5069-L310ERMS3', '5069-L320ERMS3', '5069-L330ERMS3',
    '5069-L340ERMS3', '5069-L350ERMS3', '5069-L380ERMS3', '5069-L3100ERMS3',
    '5069-L310ERMS3K', '5069-L320ERMS3K', '5069-L330ERMS3K', '5069-L350ERMS3K',
  ],
  'compactlogix-5480': ['5069-L430ERMW', '5069-L450ERMW', '5069-L4100ERMW', '5069-L4200ERMW'],
};

const familyOfModel = new Map(Object.entries(families).flatMap(([family, models]) => models.map(model => [model, family] as const)));

export function getRLLControllerFamily(processor?: string): string | undefined {
  if (!processor) return undefined;
  const catalog = processor.toUpperCase();
  const exact = familyOfModel.get(catalog);
  if (exact) return exact;
  // Rockwell ControlLogix/GuardLogix 5580 systems controller table:
  // https://www.rockwellautomation.com/en-gb/docs/technical/logix5000/_online/1756-um543/controllogix-5580-and-guardlogix-5580-controllers-/controllogix-and-guardlogix-systems.html
  // Anchoring excludes safety partners and unknown suffixes; NSE is a standard model.
  if (/^1756-L7[1-5]$/.test(catalog)) return 'controllogix-5570';
  if (/^1756-L7[1-3]S$/.test(catalog)) return 'guardlogix-5570';
  if (/^1756-L8[1-5](?:E|EK|E-NSE|EXT|EP)$/.test(catalog)) return 'controllogix-5580';
  if (/^1756-L8[1-5](?:ES|EXTS|ESK)$/.test(catalog)) return 'guardlogix-5580';
  // Rockwell 1756-PP030A-EN-P (September 2025), documented 5590 catalog forms.
  // https://literature.rockwellautomation.com/idc/groups/literature/documents/pp/1756-pp030_-en-p.pdf
  if (/^1756-L9\d{2}(?:TS|TSXT|TPSXT)$/.test(catalog)) return 'controllogix-5590';
  return undefined;
}
