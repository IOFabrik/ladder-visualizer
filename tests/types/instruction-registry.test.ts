import { resolveRLLInstruction } from '../../src/rll';
import { describe, it, expect, beforeEach } from 'vitest';
import {
  InstructionRegistry,
  InstructionDefinition,
  createInstructionRegistry,
  createEmptyInstructionRegistry,
  globalInstructionRegistry,
  DEFAULT_INSTRUCTIONS,
  getRLLResolutionContext,
  registerAOI,
  registerAOIs,
  clearAOIs,
  isAOI,
  AOIRegistrationInfo,
} from '../../src/types/instruction-registry';
import { getInstructionCategory, getInstructionDisplayName, getInstructionParameterLabels } from '../../src/types/instructions';

describe('InstructionRegistry', () => {
  let registry: InstructionRegistry;

  beforeEach(() => {
    registry = createEmptyInstructionRegistry();
  });

  describe('register', () => {
    it('should register a new instruction definition', () => {
      const definition: InstructionDefinition = {
        mnemonic: 'TEST',
        category: 'other',
        displayName: 'Test Instruction',
        parameterLabels: ['Param1', 'Param2'],
        symbolType: 'box',
      };

      registry.register(definition);

      expect(registry.has('TEST')).toBe(true);
      expect(registry.get('TEST')).toEqual(definition);
    });

    it('should throw error when registering duplicate without overwrite', () => {
      const definition: InstructionDefinition = {
        mnemonic: 'TEST',
        category: 'other',
        displayName: 'Test',
        parameterLabels: [],
        symbolType: 'box',
      };

      registry.register(definition);
      expect(() => registry.register(definition)).toThrow("Instruction 'TEST' is already registered");
    });

    it('should allow overwriting with option', () => {
      const definition1: InstructionDefinition = {
        mnemonic: 'TEST',
        category: 'other',
        displayName: 'Original',
        parameterLabels: [],
        symbolType: 'box',
      };
      const definition2: InstructionDefinition = {
        mnemonic: 'TEST',
        category: 'math',
        displayName: 'Updated',
        parameterLabels: ['A'],
        symbolType: 'box',
      };

      registry.register(definition1);
      registry.register(definition2, { overwrite: true });

      expect(registry.get('TEST')?.displayName).toBe('Updated');
      expect(registry.getCategory('TEST')).toBe('math');
    });
  });

  describe('getCategory', () => {
    it('should return correct category for registered instruction', () => {
      registry.register({
        mnemonic: 'XIC',
        category: 'input',
        displayName: 'Examine If Closed',
        parameterLabels: ['Bit'],
        symbolType: 'contact',
      });

      expect(registry.getCategory('XIC')).toBe('input');
    });

    it('should return "other" for unknown instruction', () => {
      expect(registry.getCategory('UNKNOWN')).toBe('other');
    });
  });

  describe('getDisplayName', () => {
    it('should return display name for registered instruction', () => {
      registry.register({
        mnemonic: 'TON',
        category: 'timer',
        displayName: 'Timer On Delay',
        parameterLabels: ['Timer', 'Preset', 'Accum'],
        symbolType: 'box',
      });

      expect(registry.getDisplayName('TON')).toBe('Timer On Delay');
    });

    it('should return mnemonic for unknown instruction', () => {
      expect(registry.getDisplayName('CUSTOM')).toBe('CUSTOM');
    });
  });

  describe('getParameterLabels', () => {
    it('should return parameter labels for registered instruction', () => {
      registry.register({
        mnemonic: 'ADD',
        category: 'math',
        displayName: 'Add',
        parameterLabels: ['Source A', 'Source B', 'Dest'],
        symbolType: 'box',
      });

      expect(registry.getParameterLabels('ADD')).toEqual(['Source A', 'Source B', 'Dest']);
    });

    it('should return empty array for unknown instruction', () => {
      expect(registry.getParameterLabels('UNKNOWN')).toEqual([]);
    });
  });

  describe('getMnemonicsByCategory', () => {
    it('should return all mnemonics in a category', () => {
      registry.register({
        mnemonic: 'XIC',
        category: 'input',
        displayName: 'XIC',
        parameterLabels: [],
        symbolType: 'contact',
      });
      registry.register({
        mnemonic: 'XIO',
        category: 'input',
        displayName: 'XIO',
        parameterLabels: [],
        symbolType: 'contact',
      });
      registry.register({
        mnemonic: 'OTE',
        category: 'output',
        displayName: 'OTE',
        parameterLabels: [],
        symbolType: 'coil',
      });

      const inputs = registry.getMnemonicsByCategory('input');
      expect(inputs).toContain('XIC');
      expect(inputs).toContain('XIO');
      expect(inputs).not.toContain('OTE');
    });
  });

  describe('clone', () => {
    it('should create independent copy of registry', () => {
      registry.register({
        mnemonic: 'TEST',
        category: 'other',
        displayName: 'Test',
        parameterLabels: [],
        symbolType: 'box',
      });

      const clone = registry.clone();
      registry.clear();

      expect(registry.has('TEST')).toBe(false);
      expect(clone.has('TEST')).toBe(true);
    });
  });
});

describe('contextual built-in compatibility projection', () => {
  it('snapshots constructor and returned declarations while preserving lookup callback identity', () => {
    const provenance = [{ kind: 'caller' as const, reference: 'mutable-constructor-test' }];
    const definition = {
      id: 'Mutable', mnemonic: 'Mutable', displayName: 'Mutable', category: 'other' as const,
      symbolType: 'box' as const, provenance,
      signatures: [{ kind: 'fixed' as const, minimum: 1, maximum: 1, provenance,
        operands: [{ id: 'value', label: 'Original', types: ['DINT'], provenance }],
      }],
    };
    const aoi = { name: 'OwnedAOI', parameters: [{ name: 'Input', usage: 'Input' as const,
      dataType: 'DINT', required: true, visible: true }] };
    const lookupOperandType = () => 'DINT';
    const registry = createInstructionRegistry({ customDefinitions: [definition], aois: [aoi], lookupOperandType });
    definition.signatures[0].operands[0].label = 'Changed externally';
    definition.signatures[0].operands[0].types.push('REAL');
    aoi.parameters[0].name = 'Changed externally';

    const source = { mnemonic: 'Mutable', operands: ['Value'] };
    expect(registry.getParameterLabels('Mutable')).toEqual(['Original']);
    expect(resolveRLLInstruction(source, registry.getResolutionContext()).operands[0])
      .toMatchObject({ label: 'Original', types: ['DINT'] });
    expect(registry.getParameterLabels('OwnedAOI')).toEqual(['Instance', 'Input']);
    expect(Object.isFrozen(definition)).toBe(false);
    expect(Object.isFrozen(aoi)).toBe(false);

    const returned = registry.getResolutionContext();
    (returned.customDefinitions![0].signatures[0].operands[0] as { label: string }).label = 'Changed return value';
    (returned.aois![0].parameters[0] as { name: string }).name = 'Changed return value';
    expect(registry.getResolutionContext().lookupOperandType).toBe(lookupOperandType);
    expect(resolveRLLInstruction(source, registry.getResolutionContext()).operands[0].label).toBe('Original');
    expect(registry.getResolutionContext().aois?.[0].parameters[0].name).toBe('Input');
  });

  it('does not invent default applicability for context-free built-ins', () => {
    expect(DEFAULT_INSTRUCTIONS).toEqual([]);
    expect(globalInstructionRegistry.getCategory('XIC')).toBe('other');
    expect(getInstructionCategory('OTE')).toBe('other');
    expect(getInstructionDisplayName('TON')).toBe('TON');
    expect(getInstructionParameterLabels('MOV')).toEqual([]);
    expect(createInstructionRegistry().has('XIC')).toBe(false);
  });

  it('projects only definitions for applicable version and controller metadata', () => {
    const registry = createInstructionRegistry({ softwareRevision: '34.01', processorType: '1756-L85E' });
    expect(getInstructionCategory('XIC', registry)).toBe('input');
    expect(getInstructionCategory('OTE', registry)).toBe('output');
    expect(getInstructionParameterLabels('MOV', registry)).not.toEqual([]);
    expect(createInstructionRegistry({ softwareRevision: '99.00', processorType: '1756-L85E' }).has('XIC')).toBe(false);
    expect(createInstructionRegistry({ softwareRevision: '34.01' }).has('XIC')).toBe(false);
  });

  it('keeps explicit removal and empty registries authoritative during binding', () => {
    const registry = createInstructionRegistry({ softwareRevision: '34.01', processorType: '1756-L85E' });
    registry.remove('XIC');
    const source = { mnemonic: 'XIC', operands: ['Start'] };
    expect(resolveRLLInstruction(source, getRLLResolutionContext({ instructionRegistry: registry })).status).toBe('unavailable');
    registry.clear();
    expect(resolveRLLInstruction({ mnemonic: 'OTE', operands: ['Run'] }, getRLLResolutionContext({ instructionRegistry: registry })).status).toBe('unavailable');
    expect(resolveRLLInstruction(source, getRLLResolutionContext({ instructionRegistry: createEmptyInstructionRegistry(),
      rll: { softwareRevision: '34.01', processorType: '1756-L85E' } })).status).toBe('unavailable');
  });

  it('preserves caller labels without inventing roles or types', () => {
    const registry = createEmptyInstructionRegistry();
    registry.register({ mnemonic: 'CUSTOM', category: 'other', displayName: 'Caller operation',
      parameterLabels: ['Chosen label'], symbolType: 'box' });
    const before = resolveRLLInstruction({ mnemonic: 'CUSTOM', operands: ['A', 'B'] },
      getRLLResolutionContext({ instructionRegistry: registry }));
    expect(before.presentation.rows.map(row => row.label)).toEqual(['Chosen label', 'Param 2']);
    expect(before.operands.every(operand => operand.role === undefined && operand.types === undefined)).toBe(true);
    registry.remove('CUSTOM');
    expect(before.presentation.rows[0].label).toBe('Chosen label');
    expect(resolveRLLInstruction({ mnemonic: 'CUSTOM', operands: ['A'] },
      getRLLResolutionContext({ instructionRegistry: registry })).status).toBe('unavailable');
  });
});

describe('Custom instruction registration', () => {
  it('should allow registering custom Add-On Instructions (AOIs)', () => {
    const aoiDefinition: InstructionDefinition = {
      mnemonic: 'MyCustomAOI',
      category: 'other',
      displayName: 'My Custom Add-On Instruction',
      parameterLabels: ['Input1', 'Input2', 'Output'],
      symbolType: 'box',
      description: 'A custom AOI for specialized logic',
    };

    globalInstructionRegistry.register(aoiDefinition);

    expect(getInstructionCategory('MyCustomAOI')).toBe('other');
    expect(getInstructionDisplayName('MyCustomAOI')).toBe('My Custom Add-On Instruction');
    expect(getInstructionParameterLabels('MyCustomAOI')).toEqual(['Input1', 'Input2', 'Output']);
  });
});

describe('AOI Registration Utilities', () => {
  let registry: InstructionRegistry;

  beforeEach(() => {
    registry = createEmptyInstructionRegistry();
  });

  describe('registerAOI', () => {
    it('should register an AOI as an instruction with category "aoi"', () => {
      const aoiInfo: AOIRegistrationInfo = {
        name: 'Analog_Input',
        description: 'AOI for analog input scaling and alarming',
        parameters: [
          { name: 'EnableIn', usage: 'Input', visible: false },
          { name: 'EnableOut', usage: 'Output', visible: false },
          { name: 'In_Raw', usage: 'Input', visible: true },
          { name: 'Out_PV', usage: 'Output', visible: true },
        ],
      };

      registerAOI(registry, aoiInfo);

      expect(registry.has('Analog_Input')).toBe(true);
      expect(registry.getCategory('Analog_Input')).toBe('aoi');
      expect(registry.getDisplayName('Analog_Input')).toBe('Analog_Input');
      expect(registry.getSymbolType('Analog_Input')).toBe('box');
    });

    it('projects the callable signature while retaining all declared AOI flags', () => {
      const aoiInfo: AOIRegistrationInfo = {
        name: 'Discrete_Valve',
        parameters: [
          { name: 'EnableIn', usage: 'Input', dataType: 'BOOL', required: false, visible: false },
          { name: 'EnableOut', usage: 'Output', dataType: 'BOOL', required: false, visible: false },
          { name: 'Command', usage: 'Input', dataType: 'DINT', required: true, visible: true },
          { name: 'Feedback', usage: 'Input', dataType: 'DINT', required: true, visible: true },
          { name: 'Output', usage: 'Output', dataType: 'DINT', required: true, visible: true },
        ],
      };

      registerAOI(registry, aoiInfo);

      const labels = registry.getParameterLabels('Discrete_Valve');
      expect(labels).toEqual(['Instance', 'Command', 'Feedback', 'Output']);
      expect(registry.getResolutionContext().aois).toEqual([aoiInfo]);
      expect(labels).not.toContain('EnableIn');
      expect(labels).not.toContain('EnableOut');
    });
  });

  describe('registerAOIs', () => {
    it('should register multiple AOIs at once', () => {
      const aois: AOIRegistrationInfo[] = [
        {
          name: 'Analog_Input',
          parameters: [{ name: 'In_Raw', usage: 'Input', visible: true }],
        },
        {
          name: 'Discrete_Valve',
          parameters: [{ name: 'Command', usage: 'Input', visible: true }],
        },
        {
          name: 'PF525_VFD_E_ENET',
          description: 'VFD Motor Control',
          parameters: [
            { name: 'PF525_In', usage: 'InOut', visible: true },
            { name: 'PF525_Out', usage: 'InOut', visible: true },
          ],
        },
      ];

      registerAOIs(registry, aois);

      expect(registry.has('Analog_Input')).toBe(true);
      expect(registry.has('Discrete_Valve')).toBe(true);
      expect(registry.has('PF525_VFD_E_ENET')).toBe(true);
      expect(registry.getMnemonicsByCategory('aoi')).toHaveLength(3);
    });
  });

  describe('clearAOIs', () => {
    it('should remove all AOI registrations', () => {
      // Register some AOIs
      const aois: AOIRegistrationInfo[] = [
        { name: 'AOI1', parameters: [] },
        { name: 'AOI2', parameters: [] },
      ];
      registerAOIs(registry, aois);

      // Also register a non-AOI instruction
      registry.register({
        mnemonic: 'CUSTOM',
        category: 'other',
        displayName: 'Custom',
        parameterLabels: [],
        symbolType: 'box',
      });

      expect(registry.has('AOI1')).toBe(true);
      expect(registry.has('AOI2')).toBe(true);
      expect(registry.has('CUSTOM')).toBe(true);

      // Clear only AOIs
      const removedCount = clearAOIs(registry);

      expect(removedCount).toBe(2);
      expect(registry.has('AOI1')).toBe(false);
      expect(registry.has('AOI2')).toBe(false);
      expect(registry.has('CUSTOM')).toBe(true); // Non-AOI should remain
    });
  });

  describe('isAOI', () => {
    it('should return true for registered AOIs', () => {
      registerAOI(registry, {
        name: 'TestAOI',
        parameters: [],
      });

      expect(isAOI('TestAOI', registry)).toBe(true);
    });

    it('should return false for non-AOI instructions', () => {
      registry.register({
        mnemonic: 'TON',
        category: 'timer',
        displayName: 'Timer',
        parameterLabels: [],
        symbolType: 'box',
      });

      expect(isAOI('TON', registry)).toBe(false);
    });

    it('should return false for unknown instructions', () => {
      expect(isAOI('UNKNOWN', registry)).toBe(false);
    });
  });

  describe('removeByCategory', () => {
    it('should remove all instructions in a category', () => {
      // Register instructions in different categories
      registry.register({
        mnemonic: 'AOI1',
        category: 'aoi',
        displayName: 'AOI 1',
        parameterLabels: [],
        symbolType: 'box',
      });
      registry.register({
        mnemonic: 'AOI2',
        category: 'aoi',
        displayName: 'AOI 2',
        parameterLabels: [],
        symbolType: 'box',
      });
      registry.register({
        mnemonic: 'TON',
        category: 'timer',
        displayName: 'Timer',
        parameterLabels: [],
        symbolType: 'box',
      });

      const removedCount = registry.removeByCategory('aoi');

      expect(removedCount).toBe(2);
      expect(registry.has('AOI1')).toBe(false);
      expect(registry.has('AOI2')).toBe(false);
      expect(registry.has('TON')).toBe(true);
      expect(registry.getMnemonicsByCategory('aoi')).toHaveLength(0);
    });
  });

  describe('remove', () => {
    it('should remove a single instruction', () => {
      registry.register({
        mnemonic: 'TEST',
        category: 'other',
        displayName: 'Test',
        parameterLabels: [],
        symbolType: 'box',
      });

      expect(registry.has('TEST')).toBe(true);

      const removed = registry.remove('TEST');

      expect(removed).toBe(true);
      expect(registry.has('TEST')).toBe(false);
    });

    it('should return false when removing non-existent instruction', () => {
      const removed = registry.remove('NONEXISTENT');
      expect(removed).toBe(false);
    });
  });
});
