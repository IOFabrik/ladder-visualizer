import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTopic, qualifyInterfaces, syntaxSignatures } from './extract.mjs';
import { refineDirections } from './refine.mjs';

const parse = (html, tocPaths = []) =>
  parseTopic(html, { version: 'v34', path: 'synthetic.htm', tocPaths });
const table = (header, rows) =>
  '<table><tr>' +
  header.map((h) => `<th>${h}</th>`).join('') +
  '</tr>' +
  rows.map((row) => '<tr>' + row.map((c) => `<td>${c}</td>`).join('') + '</tr>').join('') +
  '</table>';
const operand = (name, type, description) =>
  table(['Operand', 'Data Type', 'Description'], [[name, type, description]]);

test('legacy detached content preserves heading/table order and negative availability', () => {
  const e = parse(
    '<div id="content_section"><h1>Sample (SMP)</h1><h2>Available Languages</h2><h2>Ladder Diagram</h2><p>This instruction is not available.</p><h2>Structured Text</h2><p>SMP(tag);</p><h2>Operands</h2><h2>Structured Text</h2>' +
      operand('tag', 'SAMPLE', 'Sample structure') +
      '<h2>Execution</h2>' +
      operand('not an operand', 'BOOL', 'Example only') +
      '</div>'
  );
  assert.equal(e.languages.find((l) => l.language === 'RLL').availability, 'unavailable');
  assert.equal(e.tables.length, 1);
  assert.equal(e.tables[0].language, 'ST');
  assert.equal(e.syntax[0].text, 'SMP(tag);');
});

test('controller-specific type columns and merged rows remain aligned', () => {
  const e = parse(
    '<h1>Sample</h1><h2>Operands</h2><table><tr><th>Operand</th><th>Data Type Controller A</th><th>Data Type Controller B</th><th>Description</th></tr><tr><td rowspan="2">Source</td><td>INT</td><td>LINT</td><td>Mode one</td></tr><tr><td>REAL</td><td>LREAL</td><td>Mode two</td></tr></table>'
  );
  assert.deepEqual(e.tables[0].rows[1], ['Source', 'REAL', 'LREAL', 'Mode two']);
  assert.equal(e.tables[0].fields[0].dataTypes[1].qualification, 'Data Type Controller B');
  assert.equal(e.tables[0].fields[0].dataTypes[1].value, 'LINT LREAL');
  assert.deepEqual(e.tables[0].fields[0].source.rows, [1, 2]);
});

test('nested callouts preceding the real header do not displace operands', () => {
  const e = parse(
    '<h1>Sample</h1><h2>Operands</h2><table><tr><td colspan="3"><table><tr><td>Tip</td><td>Controller restriction</td></tr></table></td></tr><tr><th>Input Operands (Left Pins)</th><th>Data Type</th><th>Description</th></tr><tr><td>SourceA</td><td>REAL</td><td>Input</td></tr></table>'
  );
  assert.equal(e.tables.length, 1);
  assert.equal(e.tables[0].fields[0].name, 'SourceA');
  assert.equal(e.tables[0].fields[0].direction.role, 'input');
});

test('vendor operand names do not override evidence-backed data flow', () => {
  const e = parse(
    '<h1>Subroutine (SBR)</h1><h2>Operands</h2>' +
      operand(
        'Input Par',
        'DINT',
        'Tag in this routine into which to copy the corresponding input parameter.'
      )
  );
  assert.equal(e.tables[0].fields[0].direction.role, 'output');
  assert.equal(e.tables[0].fields[0].direction.basis, 'derived');
  const unknown = parse(
    '<h1>Sample</h1><h2>Operands</h2>' + operand('Input Par', 'DINT', 'Parameter.')
  );
  assert.equal(unknown.tables[0].fields[0].direction.role, null);
});

test('Oxygen secondary headings partition combined instructions', () => {
  const e = parse(
    '<main><h1>First (AAA), Second (BBB)</h1><p class="subheading">Operands</p><p class="subheading">Ladder Diagram</p><p class="subheading2">AAA Instruction</p>' +
      operand('A', 'DINT', 'First') +
      '<p class="subheading2">BBB Instruction</p>' +
      operand('B', 'BOOL', 'Second') +
      '</main>'
  );
  assert.deepEqual(e.mnemonics, ['AAA', 'BBB']);
  assert.deepEqual(
    e.tables.map((t) => t.instruction),
    ['AAA', 'BBB']
  );
});

test('shared structure membership follows explicit operand data types', () => {
  const e = parse(
    '<h1>Sample (SMP)</h1><h2>Available Languages</h2><h2>Structured Text</h2><h2>Function Block</h2><h2>Operands</h2><h2>Structured Text</h2>' +
      operand('tag', 'SAMPLE', 'Structure') +
      '<h2>Function Block</h2>' +
      operand('tag', 'SAMPLE', 'Structure') +
      '<h2>SAMPLE Structure</h2>' +
      table(
        ['Input Parameter', 'Data Type', 'Description'],
        [['Enable', 'BOOL', 'Default is true.']]
      ) +
      table(['Output Parameter', 'Data Type', 'Description'], [['Result', 'DINT', 'Result.']])
  );
  const interfaces = qualifyInterfaces(e);
  assert.equal(interfaces.length, 2);
  for (const i of interfaces) {
    assert.equal(i.operandTables.length, 1);
    assert.equal(i.memberTables.length, 2);
  }
});

test('FBD function and block remain distinct', () => {
  const e = parse(
    '<h1>Sample (SMP)</h1><h2>Available Languages</h2><h2>Function Block Diagram</h2><h2>Operands</h2><h2>FBD Block</h2>' +
      operand('tag', 'SAMPLE', 'Structure') +
      '<h2>FBD Function</h2>' +
      table(['Input Operands', 'Data Type', 'Description'], [['Source', 'LINT', 'Value']])
  );
  assert.deepEqual(
    qualifyInterfaces(e).map((i) => i.form),
    ['block', 'function']
  );
});

test('known contradictory time type is preserved with a diagnostic', () => {
  const e = parse(
    '<h1>Sample</h1><h2>Operands</h2>' +
      table(
        ['Output Parameter', 'Data Type', 'Description'],
        [['ACC', 'BOOL', 'Accumulated time in milliseconds.']]
      )
  );
  assert.equal(e.tables[0].fields[0].dataTypes[0].value, 'BOOL');
  assert.equal(e.issues[0].code, 'source-type-inconsistency');
});

test('SFC task-oriented member columns and qualifiers are captured', () => {
  const e = parse(
    '<h1>Action</h1><h2>Description</h2>' +
      table(
        ['If you want to', 'Then check or set this member', 'Data type', 'Details'],
        [['Track activity', 'Active', 'BOOL', 'State']]
      ) +
      '<h2>Qualifier</h2>' +
      table(
        ['If', 'Then assign this qualifier', 'Which Means'],
        [['Active while step active', 'N', 'Non-Stored']]
      ),
    [['SFC Instructions', 'Action']]
  );
  assert.equal(e.tables[0].fields[0].name, 'Active');
  assert.equal(e.tables[0].fields[0].direction.basis, 'unknown');
  assert.equal(e.constructTables[0].rows[0][1], 'N');
});

test('ST operator/function tables retain their documented type qualification', () => {
  const e = parse(
    '<h1>Use arithmetic operators</h1>' +
      table(['To', 'Use this operator', 'Optimal data type'], [['Add', '+', 'DINT, REAL']]),
    [['Instruction Set', 'Structured Text Attributes', 'Use arithmetic operators']]
  );
  assert.equal(e.kind, 'language-construct');
  assert.equal(e.constructTables[0].headers[2], 'Optimal data type');
  assert.equal(e.languages[0].language, 'ST');
});

test('plain paragraph headings and inline ST syntax are treated as interface declarations', () => {
  const e = parse(
    '<main><h1>Sample (SMP)</h1><p>Available Language</p><p>Ladder Diagram</p><p>Structured text: SMP(Tag)</p><p>Supported Operands</p>' +
      operand('Tag', 'BOOL', 'Value') +
      '</main>'
  );
  assert.deepEqual(
    e.languages.map((l) => l.language),
    ['RLL', 'ST']
  );
  assert.equal(syntaxSignatures(e)[0].arguments[0].matchingFields.length, 1);
  assert(qualifyInterfaces(e).every((i) => i.operandTables.length === 1));
});

test('headers ending in Data Type and mixed-case/slash instruction identities are preserved', () => {
  const e = parse(
    '<h1>Example (IsINF/SQRT)</h1><h2>Operands</h2>' +
      table(['Operand', 'Controller X Data Type', 'Description'], [['Source', 'LREAL', 'Value']])
  );
  assert.deepEqual(e.mnemonics, ['IsINF', 'SQRT']);
  assert.equal(e.tables[0].fields[0].dataTypes[0].value, 'LREAL');
});

test('instruction separators inside operand tables are not operands', () => {
  const e = parse(
    '<h1>Jump (JMP) and Label (LBL)</h1><h2>Operands</h2><table><tr><th>Operand</th><th>Format</th><th>Description</th></tr><tr><td colspan="3">JMP instruction</td></tr><tr><td>Label name</td><td>label name</td><td>Jump target</td></tr><tr><td colspan="3">LBL instruction</td></tr><tr><td>Label name</td><td>label name</td><td>Destination label</td></tr></table>'
  );
  assert.deepEqual(
    e.tables[0].fields.map((f) => f.instruction),
    ['JMP', 'LBL']
  );
  assert.deepEqual(
    e.tables[0].fields.map((f) => f.dataTypes),
    [[], []]
  );
});

test('explicit empty operands and contradictory availability remain separate claims', () => {
  const e = parse(
    '<h1>Example (SMP)</h1><h2>Available Languages</h2><h2>Ladder Diagrams</h2><h2>Structured Text</h2><p>SMP();</p><h2>Operands</h2><h2>Structured Text</h2><p>This instruction is not available in structured text.</p><p>Use parentheses even though there are no operands.</p>'
  );
  assert.equal(e.languages.find((l) => l.language === 'ST').availability, 'documented');
  assert.equal(e.noOperands.length, 1);
  assert.equal(e.issues[0].code, 'source-availability-inconsistency');
  assert.deepEqual(syntaxSignatures(e)[0].arguments, []);
});

test('description-derived bit and data access does not use operand names or downstream effects', () => {
  const e = parse(
    '<h1>Sample</h1><h2>Operands</h2>' +
      table(
        ['Operand', 'Type', 'Description'],
        [
          ['A', 'BOOL', 'The bit to test.'],
          ['B', 'BOOL', 'The bit to modify.'],
          ['C', 'DINT', 'Value to move.'],
          ['Dest', 'DINT', 'Parameter.'],
          ['Preset', 'DINT', 'If invalid, the instruction sets the error bit.'],
        ]
      )
  );
  refineDirections(e);
  assert.deepEqual(
    e.tables[0].fields.map((f) => f.direction.role),
    ['input', 'output', 'input', null, null]
  );
});
