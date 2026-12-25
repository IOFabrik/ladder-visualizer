import { describe, expect, it } from 'vitest';
import { buildModuleHierarchy, indexExplodedPreview, type ModuleHierarchyNode } from '../../src';
import { preview, root } from './selected-declaration-fixtures';
import { parseController } from '../parse-controller';

const path = (name: string) => `${root}/Modules/${name}.xml`;
const module = (name: string, attributes = '', ports = '') => `<Module Name="${name}" ${attributes}>${ports ? `<Ports>${ports}</Ports>` : ''}</Module>`;
const port = (id: number, type: string, address: string, size?: number, upstream = false) =>
  `<Port Id="${id}" Type="${type}" Address="${address}" Upstream="${upstream}">${size === undefined ? '' : `<Bus Size="${size}"/>`}</Port>`;
const shape = (nodes: ModuleHierarchyNode[]): unknown[] => nodes.map(node => node.kind === 'unresolved'
  ? ['unresolved', shape(node.children)] : node.kind === 'bus'
    ? ['bus', node.module.name, node.port.id, node.port.type, node.port.busSize, shape(node.children)]
    : [node.kind, node.module.name, ...(node.kind === 'module' ? [node.module.slot, !!node.unresolved] : []), shape(node.children)]);

describe('bounded module topology in the public preview index', () => {
  it.each(['33.00', '34.01', '35.00'])('matches independently expected chassis, buses and numeric slots for %s', async revision => {
    const modules = [
      module('Local', 'CatalogNumber="1756-L73" ParentModule="Local" ParentModPortId="1"', port(1, 'ICP', '0', 17, true)),
      module('Adapter', 'CatalogNumber="1734-AENT" ProductType="12" ParentModule="Local" ParentModPortId="1"',
        port(1, 'ICP', '2', undefined, true) + port(2, 'PointIO', '0', 4) + port(3, 'ICP', '0', 7)),
      module('Slot10', 'ParentModule="Local" ParentModPortId="1"', port(1, 'ICP', '10', undefined, true)),
      module('Slot2', 'ParentModule="Adapter" ParentModPortId="2"', port(1, 'ICP', '2', undefined, true)),
      module('Point1', 'ParentModule="Adapter" ParentModPortId="2"', port(1, 'PointIO', '1', undefined, true)),
      module('UnknownPort', 'ParentModule="Adapter" ParentModPortId="99"'),
    ];
    const input = preview(Object.fromEntries(modules.map((xml, i) => [path(['Local', 'Adapter', 'Slot10', 'Slot2', 'Point1', 'UnknownPort'][i]), xml])), revision);
    const originalMetadata = input.source.readXmlMetadata!;
    const requests: string[][] = [];
    const source = { ...input.source, readXmlMetadata: async (file: string, paths: readonly string[], limit: number) => {
      requests.push([...paths]);
      expect(limit).toBe(256 * 1024);
      return originalMetadata(file, paths, limit);
    } };
    const index = await indexExplodedPreview(source);
    const entries = index.propertyEntries!.filter(entry => entry.kind === 'module');
    expect(entries.every(entry => entry.moduleTopology)).toBe(true);
    expect(requests.every(paths => paths.includes('Ports/Port/Bus'))).toBe(true);
    expect(input.reads.filter(file => file.includes('/Modules/'))).toEqual([]);
    expect(input.projections).toEqual([]);
    const actual = shape(buildModuleHierarchy(entries.map(entry => entry.moduleTopology!)));
    expect(actual).toEqual([
      ['bus', 'Local', 1, 'Backplane', 17, [
        ['module', 'Local', 0, false, []],
        ['module', 'Adapter', 2, false, [
          ['module', 'UnknownPort', undefined, false, []],
          ['bus', 'Adapter', 2, 'PointIO', 4, [
            ['module', 'Point1', 1, false, []], ['module', 'Slot2', 2, false, []],
          ]],
          ['bus', 'Adapter', 3, 'Backplane', 7, []],
        ]],
        ['module', 'Slot10', 10, false, []],
      ]],
    ]);
    const document = `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="${revision}" TargetType="Controller" TargetName="Fixture"><Controller Name="Fixture"><Modules>${modules.join('')}</Modules></Controller></RSLogix5000Content>`;
    const l5x = parseController(document);
    expect(l5x.success).toBe(true);
    expect(actual).toEqual(shape(buildModuleHierarchy(l5x.data!.modules)));
    expect(entries.find(entry => entry.name === 'Adapter')?.moduleTopology).toMatchObject({
      category: 'Communication', parentModuleName: 'Local', parentPortId: 1, slot: 2,
      connections: [], ports: [{ id: 1, type: 'Backplane' }, { id: 2, type: 'PointIO', busSize: 4 }, { id: 3, type: 'Backplane', busSize: 7 }],
    });
  });

  it('retains missing, ambiguous and cyclic module relationships', async () => {
    const files = {
      [path('first')]: module('Same'), [path('second')]: module('Same'),
      [path('ambiguous')]: module('Ambiguous', 'ParentModule="Same"'),
      [path('missing')]: module('Missing', 'ParentModule="Absent"'),
      [path('cycle-a')]: module('CycleA', 'ParentModule="CycleB"'),
      [path('cycle-b')]: module('CycleB', 'ParentModule="CycleA"'),
    };
    const { source } = preview(files);
    const index = await indexExplodedPreview(source);
    const entries = index.propertyEntries!.filter(entry => entry.kind === 'module');
    expect(entries.every(entry => entry.moduleTopology)).toBe(true);
    const tree = shape(buildModuleHierarchy(entries.map(entry => entry.moduleTopology!)));
    expect(tree).toEqual([
      ['module', 'Same', undefined, false, []], ['module', 'Same', undefined, false, []],
      ['unresolved', [
        ['module', 'Ambiguous', undefined, true, []], ['module', 'CycleA', undefined, true, []],
        ['module', 'CycleB', undefined, true, []], ['module', 'Missing', undefined, true, []],
      ]],
    ]);
    expect(entries.filter(entry => entry.name === 'Same').map(entry => entry.sourcePath)).toEqual([path('first'), path('second')]);
  });

  it('does not invent a bus from an absent bus header or size', async () => {
    const { source } = preview({ [path('bare')]: module('Bare'), [path('ports')]: module('NoSize', '', port(1, 'ICP', '0')) });
    const index = await indexExplodedPreview(source);
    const modules = index.propertyEntries!.filter(entry => entry.kind === 'module').map(entry => entry.moduleTopology!);
    expect(modules.every(Boolean)).toBe(true);
    expect(shape(buildModuleHierarchy(modules))).toEqual([
      ['module', 'Bare', undefined, false, []], ['module', 'NoSize', 0, false, []],
    ]);
  });

  it.each([
    '<Ports><Port Id="1" Type="ICP"><Bus Size="4"/><Bus Size="7"/></Port></Ports>',
    '<Ports/><Ports><Port Id="1" Type="ICP"><Bus Size="4"/></Port></Ports>',
    '<Ports><UnsupportedPort Id="1" Type="ICP"><Bus Size="4"/></UnsupportedPort></Ports>',
    '<Ports><Port xmlns="urn:unknown" Id="1" Type="ICP"><Bus Size="4"/></Port></Ports>',
    '<EncodedData>opaque</EncodedData>',
    '<Ports><![CDATA[opaque ports]]></Ports>',
  ])('keeps unsupported topology unavailable instead of fabricating an empty graph: %s', async body => {
    const { source } = preview({ [path('unknown')]: `<Module Name="Unknown">${body}</Module>` });
    const index = await indexExplodedPreview(source);
    expect(index.available).toBe(true);
    const entry = index.propertyEntries!.find(entry => entry.kind === 'module')!;
    expect(entry.moduleTopology).toBeUndefined();
    expect(entry.sourcePath).toBe(path('unknown'));
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_METADATA', path: path('unknown') }));
  });

  it.each([
    '<Ports><Port Id="1" Type="ICP"><Bus Size="invalid"/></Port></Ports>',
    '<Ports><Port Id="missing" Type="ICP"><Bus Size="4"/></Port></Ports>',
    '<Ports><Port Type="ICP"><Bus Size="4"/></Port></Ports>',
    '<Ports><Port Id="1" Type="ICP" Address="2invalid"/></Ports>',
  ])('does not invent numeric topology from unsupported attributes: %s', async body => {
    const { source } = preview({ [path('numeric')]: `<Module Name="Numeric">${body}<Communications><Connections><Connection><InputTag DataType="DINT"/></Connection></Connections></Communications></Module>` });
    const index = await indexExplodedPreview(source);
    expect(index.propertyEntries!.find(entry => entry.kind === 'module')?.moduleTopology).toBeUndefined();
    expect(index.declarations.map(entry => entry.name)).toEqual(['Numeric:I']);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_MODULE_TOPOLOGY', path: path('numeric') }));
  });

  it.each(['1', '01'])('rejects duplicate numeric port identity 1 and %s without assigning children to either bus', async secondId => {
    const rackPath = path('physical-rack');
    const rack = `<Module Name="Rack"><Ports><Port Id="1" Type="ICP"><Bus Size="4"/></Port><Port Id="${secondId}" Type="PointIO"><Bus Size="7"/></Port></Ports><Communications><Connections><Connection><InputTag DataType="DINT"/></Connection></Connections></Communications></Module>`;
    const input = preview({ [rackPath]: rack,
      [path('child')]: module('Child', 'ParentModule="Rack" ParentModPortId="1"', port(1, 'ICP', '2', undefined, true)),
    });
    const index = await indexExplodedPreview(input.source);
    expect(index.available).toBe(true);
    const entries = index.propertyEntries!.filter(entry => entry.kind === 'module');
    expect(entries).toHaveLength(2);
    const entry = entries.find(entry => entry.sourcePath === rackPath)!;
    expect(entry.name).toBe('Rack');
    expect(entry.moduleTopology).toBeUndefined();
    expect(index.declarations).toContainEqual(expect.objectContaining({ name: 'Rack:I', sourcePath: rackPath }));
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_MODULE_TOPOLOGY', path: rackPath }));
    expect(input.reads.filter(file => file.includes('/Modules/'))).toEqual([]);
    const available = entries.flatMap(entry => entry.moduleTopology ? [entry.moduleTopology] : []);
    expect(shape(buildModuleHierarchy(available))).toEqual([
      ['unresolved', [['module', 'Child', 2, true, []]]],
    ]);
    const original = await input.source.readBytes(entry.sourcePath, { offset: 0, length: new TextEncoder().encode(rack).length });
    expect(new TextDecoder().decode(original)).toBe(rack);
  });

  it('keeps unrelated navigation available when one module projection cannot be read', async () => {
    const input = preview({ [path('healthy')]: module('Healthy'), [path('unreadable')]: module('Unreadable') });
    const read = input.source.readXmlMetadata!;
    const index = await indexExplodedPreview({ ...input.source, readXmlMetadata: async (file, paths, limit) => {
      if (file === path('unreadable')) throw new Error('unreadable');
      return read(file, paths, limit);
    } });
    expect(index.propertyEntries!.find(entry => entry.name === 'Healthy')?.moduleTopology?.name).toBe('Healthy');
    expect(index.propertyEntries!.find(entry => entry.sourcePath === path('unreadable'))?.moduleTopology).toBeUndefined();
  });
});
