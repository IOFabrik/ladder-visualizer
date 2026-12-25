import type { NormalizedModule, PlcDocument } from '../types';
import { SourceAttributeInspector, type SourceAttributeInspectorProps } from './SourceAttributeInspector';
import { tableStyles } from './table/tableStyles';

export interface ModuleInfoTableProps extends Pick<SourceAttributeInspectorProps, 'tableOnly' | 'pinName' | 'sourceElements' | 'initialPath'> {
  module: NormalizedModule;
  /** Enables exported module, port, connection and other nested attributes. */
  document?: PlcDocument;
  className?: string;
}

/** Shared property inspection with the module's derived classification/location. */
export function ModuleInfoTable({ module, document, className = '', ...inspectorOptions }: ModuleInfoTableProps) {
  const summary = [module.category, module.slot === undefined ? undefined : `Slot ${module.slot}`].filter(Boolean).join(' · ');
  return <section className={`module-info-table ${className}`} style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
    <div style={tableStyles.countText}>
      {document && module.description && <p>{module.description}</p>}
      {summary && <p style={{ margin: 0 }}>{summary}</p>}
    </div>
    <div style={{ flex: 1, minHeight: 0 }}><SourceAttributeInspector {...inspectorOptions} document={document} value={module} /></div>
  </section>;
}
