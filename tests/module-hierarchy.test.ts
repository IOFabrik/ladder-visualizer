import { describe, expect, it } from 'vitest';
import { buildModuleHierarchy } from '../src/module-hierarchy';
import type { NormalizedModule } from '../src/types';

const module = (name: string, extra: Partial<NormalizedModule> = {}): NormalizedModule => ({
  id: 0, name, inhibited: false, majorFault: false, safetyEnabled: false, ports: [], connections: [], ...extra,
});

describe('canonical Rockwell module hierarchy', () => {
  it('keeps a self-parent processor in exported slot zero of its 17-slot backplane', () => {
    const processor = module('Local', { category: 'Processor', slot: 0, parentModuleName: 'Local', parentPortId: 1,
      ports: [{ id: 1, type: 'ICP', upstream: false, busSize: 17 }] });
    const input = module('InputCard', { slot: 2, parentModuleName: 'Local', parentPortId: 1 });
    const tree = buildModuleHierarchy([processor, input]);
    expect(tree).toHaveLength(1);
    expect(tree[0]).toMatchObject({ kind: 'bus', module: processor, port: processor.ports[0] });
    expect(tree[0].children).toEqual([
      { kind: 'module', module: processor, children: [] }, { kind: 'module', module: input, children: [] },
    ]);
    expect(tree[0].kind === 'bus' && tree[0].port).toBe(processor.ports[0]);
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
    const root = module('NoBus', { ports: [{ id: 1, type: 'ICP', upstream: false }, { id: 2, type: 'Ethernet', upstream: false, busSize: 5 }] });
    expect(buildModuleHierarchy([root])).toEqual([{ kind: 'module', module: root, children: [] }]);
    const processor = module('Local', { category: 'Processor', parentModuleName: 'Local', parentPortId: 99,
      ports: [{ id: 1, type: 'ICP', upstream: false, busSize: 17 }] });
    const tree = buildModuleHierarchy([processor]);
    expect(tree[0].kind).toBe('unresolved');
    expect(tree[0].children[0]).toMatchObject({ kind: 'module', unresolved: true, module: processor });
  });
});
