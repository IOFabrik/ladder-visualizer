import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ProgramNavigator } from '../../src/components/ProgramNavigator';
import { parseString } from '../../src/parsers';

it('renders the exported canonical bus with processor and input slots in the internal bench', () => {
  const xml = `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetType="Controller" TargetName="Navigation">
<Controller Name="Navigation" Use="Target"><Modules>
<Module Name="Local" CatalogNumber="1756-L73" ParentModule="Local" ParentModPortId="1" Inhibited="false" MajorFault="false" SafetyEnabled="false"><Ports><Port Id="1" Type="ICP" Address="0" Upstream="false"><Bus Size="17"/></Port></Ports></Module>
<Module Name="InputCard" CatalogNumber="1756-IB16" ParentModule="Local" ParentModPortId="1" Inhibited="false" MajorFault="false" SafetyEnabled="false"><Ports><Port Id="1" Type="ICP" Address="2" Upstream="true"/></Ports></Module>
</Modules></Controller></RSLogix5000Content>`;
  const controller = parseString(xml, 'l5x').data!;
  const html = renderToStaticMarkup(<ProgramNavigator controller={controller} initialExpanded={new Set(['io', 'io-bus-0-1'])} />);
  expect(html).toContain('Backplane (17 slots)');
  expect(html).toContain('[0] 1756-L73 Navigation');
  expect(html.indexOf('[0] 1756-L73 Navigation')).toBeLessThan(html.indexOf('[2] 1756-IB16 InputCard'));
});
