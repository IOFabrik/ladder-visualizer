import { describe, expect, it } from 'vitest';
import { buildModuleHierarchy, type ModuleHierarchyNode } from '../src/module-hierarchy';
import type { NormalizedModule } from '../src/types';
import { parseController } from './parse-controller';

const module = (name: string, extra: Partial<NormalizedModule> = {}): NormalizedModule => ({
  id: 0, name, inhibited: false, majorFault: false, safetyEnabled: false, ports: [], connections: [], ...extra,
});

describe('canonical Rockwell module hierarchy', () => {
  it('keeps a self-parent processor in exported slot zero of its 17-slot backplane', () => {
    const processor = module('Local', { category: 'Processor', slot: 0, parentModuleName: 'Local', parentPortId: 1,
      ports: [{ id: 1, type: 'Backplane', upstream: false, busSize: 17 }] });
    const input = module('InputCard', { slot: 2, parentModuleName: 'Local', parentPortId: 1 });
    const tree = buildModuleHierarchy([processor, input]);
    expect(tree).toHaveLength(1);
    expect(tree[0]).toMatchObject({ kind: 'bus', module: processor, port: processor.ports[0] });
    expect(tree[0].children).toEqual([
      { kind: 'module', module: processor, children: [] }, { kind: 'module', module: input, children: [] },
    ]);
    expect(tree[0].kind === 'bus' && tree[0].port).toBe(processor.ports[0]);
  });

  const names = (nodes: ModuleHierarchyNode[]): unknown[] => nodes.map(node =>
    [node.kind, ...(node.kind === 'unresolved' ? [] : [node.module.name]), names(node.children)]);
  const exportedTree = (modules: string) => {
    const result = parseController(`<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="20.04" TargetType="Controller" TargetName="C"><Controller Name="C"><Modules>${modules}</Modules></Controller></RSLogix5000Content>`);
    return names(buildModuleHierarchy(result.data!.modules));
  };

  it('roots a CompactLogix controller whose own port has no bus size', () => {
    expect(exportedTree(`<Module Name="Local" CatalogNumber="1769-L35E" ProductType="14" ParentModule="Local" ParentModPortId="1"><Ports><Port Id="1" Address="0" Type="CompactLogixL35Controller" Upstream="false"><Bus/></Port></Ports></Module>
      <Module Name="Ethernet" CatalogNumber="1769-L35E Ethernet Port" ProductType="12" ParentModule="Local" ParentModPortId="1"><Ports><Port Id="1" Address="1" Type="CompactLogixL35Ethernet" Upstream="true"/></Ports></Module>
      <Module Name="Card" CatalogNumber="1769-IQ16" ParentModule="Local" ParentModPortId="1"><Ports><Port Id="1" Address="2" Type="Compact" Upstream="true"/></Ports></Module>`))
      .toEqual([['module', 'Local', [['module', 'Ethernet', []], ['module', 'Card', []]]]]);
  });

  it('groups the backplane of a controller with an unlisted catalog number', () => {
    expect(exportedTree(`<Module Name="Local" CatalogNumber="5069-L306ER" ParentModule="Local" ParentModPortId="1"><Ports><Port Id="1" Address="0" Type="ICP" Upstream="false"><Bus Size="17"/></Port></Ports></Module>
      <Module Name="Card" CatalogNumber="5069-IB16" ParentModule="Local" ParentModPortId="1"><Ports><Port Id="1" Address="2" Type="ICP" Upstream="true"/></Ports></Module>`))
      .toEqual([['bus', 'Local', [['module', 'Local', []], ['module', 'Card', []]]]]);
  });

  it.each([['Compact', 'Backplane'], ['Flex', 'Backplane'], ['5069', 'Backplane'], ['5094', 'Backplane'], ['PointIO', 'PointIO']])('groups the modules on a %s bus by slot', (type, shown) => {
    const child = (name: string, slot: number) => `<Module Name="${name}" ParentModule="Rack" ParentModPortId="1"><Ports><Port Id="1" Address="${slot}" Type="${type}" Upstream="true"/></Ports></Module>`;
    const { modules } = parseController(`<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.00" TargetType="Controller" TargetName="C"><Controller Name="C"><Modules><Module Name="Rack"><Ports><Port Id="1" Type="${type}" Upstream="false"><Bus Size="8"/></Port></Ports></Module>${child('Second', 2)}${child('First', 1)}</Modules></Controller></RSLogix5000Content>`).data!;
    expect(buildModuleHierarchy(modules)).toMatchObject([{ kind: 'module', module: { name: 'Rack' }, children: [
      { kind: 'bus', port: { type: shown, busSize: 8 }, children: [{ module: { name: 'First', slot: 1 } }, { module: { name: 'Second', slot: 2 } }] },
    ] }]);
  });

  it('groups multiple exported buses, sorts slots numerically, and retains invalid-port children', () => {
    const adapter = module('Adapter', { ports: [{ id: 1, type: 'Backplane', upstream: false, busSize: 17 },
      { id: 2, type: 'PointIO', upstream: false, busSize: 4 }] });
    const slot10 = module('Slot10', { parentModuleName: 'Adapter', parentPortId: 1, slot: 10 });
    const slot2 = module('Slot2', { parentModuleName: 'Adapter', parentPortId: 1, slot: 2 });
    const point = module('Point', { parentModuleName: 'Adapter', parentPortId: 2, slot: 1 });
    const invalidPort = module('UnknownPort', { parentModuleName: 'Adapter', parentPortId: 99 });
    expect(buildModuleHierarchy([adapter, slot10, slot2, point, invalidPort])).toEqual([
      { kind: 'module', module: adapter, children: [
        { kind: 'module', module: invalidPort, children: [] },
        { kind: 'bus', module: adapter, port: adapter.ports[0], children: [
          { kind: 'module', module: slot2, children: [] }, { kind: 'module', module: slot10, children: [] },
        ] },
        { kind: 'bus', module: adapter, port: adapter.ports[1], children: [{ kind: 'module', module: point, children: [] }] },
      ] },
    ]);
  });

  it('retains missing, ambiguous, and cyclic parents as unresolved entries', () => {
    const same1 = module('Same'), same2 = module('Same');
    const ambiguous = module('Ambiguous', { parentModuleName: 'Same' });
    const missing = module('Missing', { parentModuleName: 'Absent' });
    const cycleA = module('A', { parentModuleName: 'B' }), cycleB = module('B', { parentModuleName: 'A' });
    expect(buildModuleHierarchy([same1, same2, ambiguous, missing, cycleA, cycleB])).toEqual([
      { kind: 'module', module: same1, children: [] }, { kind: 'module', module: same2, children: [] },
      { kind: 'unresolved', children: [ambiguous, missing, cycleA, cycleB].map(value => ({ kind: 'module', module: value, unresolved: true, children: [] })) },
    ]);
  });

  it('never fabricates a bus from a missing size, unsupported port kind, or unresolved processor port', () => {
    const root = module('NoBus', { ports: [{ id: 1, type: 'Backplane', upstream: false }, { id: 2, type: 'Ethernet', upstream: false, busSize: 5 }] });
    expect(buildModuleHierarchy([root])).toEqual([{ kind: 'module', module: root, children: [] }]);
    const processor = module('Local', { category: 'Processor', parentModuleName: 'Local', parentPortId: 99,
      ports: [{ id: 1, type: 'Backplane', upstream: false, busSize: 17 }] });
    const tree = buildModuleHierarchy([processor]);
    expect(tree[0].kind).toBe('unresolved');
    expect(tree[0].children[0]).toMatchObject({ kind: 'module', unresolved: true, module: processor });
  });
});
