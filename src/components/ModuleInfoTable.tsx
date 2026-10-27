import type { NormalizedModule, PlcDocument } from '../types';
import { SourceAttributeInspector } from './SourceAttributeInspector';
import { tableStyles } from './table/tableStyles';

export interface ModuleInfoTableProps {
  module: NormalizedModule;
  /** Enables exported module, port, connection and other nested attributes. */
  document?: PlcDocument;
  className?: string;
}

/** Shared property inspection with the module's derived classification/location. */
export function ModuleInfoTable({ module, document, className = '' }: ModuleInfoTableProps) {
  return <section className={`module-info-table ${className}`} style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
    <div style={tableStyles.countText}>
      {document && module.description && <p>{module.description}</p>}
      <p style={{ margin: 0 }}>{module.category}{module.slot !== undefined && ` · Slot ${module.slot}`}</p>
    </div>
    <div style={{ flex: 1, minHeight: 0 }}><SourceAttributeInspector document={document} value={module} /></div>
  </section>;
}

export default ModuleInfoTable;
