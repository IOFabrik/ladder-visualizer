import { memo } from 'react';
import type { FBDSheetLayout } from '../../layout';
import type { LadderDiagramTheme, NormalizedFBDElement } from '../../types';
import { FBDElement } from './elements';

const terminalType = (element: NormalizedFBDElement) => element.kind === 'reference' ? element.referenceType
  : element.kind === 'connector' ? element.connectorType : undefined;

/** Wires, attachments and elements of one sheet, in sheet coordinates. */
export const FBDSheet = memo(function FBDSheet({ layout, theme }: {
  layout: FBDSheetLayout;
  theme: Required<LadderDiagramTheme>;
}) {
  return (
    <>
      {layout.connections.map(({ connection: { kind, from, to }, path }, index) => (
        <path key={`connection-${index}`} className={`fbd-connection fbd-connection-${kind}`} d={path} role="img"
          aria-label={`${kind} ${from.elementId} to ${to.elementId}`} stroke={theme.wireColor} strokeWidth={1.5} />
      ))}
      {layout.attachments.map(({ attachment: { fromElementId, toElementId }, path }, index) => (
        <path key={`attachment-${index}`} className="fbd-attachment" d={path} role="img"
          aria-label={`attachment ${fromElementId} to ${toElementId}`} stroke={theme.addressColor}
          strokeWidth={1.25} strokeDasharray="3 3" />
      ))}
      {layout.elements.map((element, index) => (
        <g key={index} className={`fbd-element fbd-element-${element.element.kind}`}
          data-element-id={'id' in element.element ? element.element.id : undefined}
          data-element-kind={element.element.kind} data-terminal-type={terminalType(element.element)}>
          <FBDElement layout={element} theme={theme} />
        </g>
      ))}
    </>
  );
});
