import type { NormalizedController, PlcDocument } from '../types';
import { SourceAttributeInspector, type SourceAttributeInspectorProps } from './SourceAttributeInspector';
import { tableStyles } from './table/tableStyles';

export interface ControllerInfoProps extends Pick<SourceAttributeInspectorProps, 'tableOnly' | 'pinName'> {
  controller: NormalizedController;
  /** Enables exact exported attributes; omitted for JSON/legacy models. */
  document?: PlcDocument;
  className?: string;
}

/** Controller properties use the common inspector; only derived counts live here. */
export function ControllerInfo({ controller, document, className = '', ...inspectorOptions }: ControllerInfoProps) {
  const counts = {
    Programs: controller.programs.length,
    Routines: controller.programs.reduce((sum, program) => sum + program.routines.length, 0),
    Tags: controller.tags.length,
    'Data Types': (controller.dataTypeCatalog ?? controller.dataTypes).length,
    AOIs: controller.aois.length,
    'I/O Modules': controller.modules.length,
  };
  return <section className={`controller-info ${className}`} style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
    <div style={tableStyles.countText}>
      {document && controller.description && <p>{controller.description}</p>}
      <dl aria-label="Project summary" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, margin: 0 }}>
        {Object.entries(counts).map(([name, count]) => <div key={name}><dt>{name}</dt><dd style={{ margin: 0 }}>{count}</dd></div>)}
      </dl>
    </div>
    <div style={{ flex: 1, minHeight: 0 }}><SourceAttributeInspector {...inspectorOptions} document={document} value={controller} /></div>
  </section>;
}

export default ControllerInfo;
