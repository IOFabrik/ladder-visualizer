import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDocumentString } from '../../src/parsers';
import { readXml } from '../../src/parsers/l5x/read-xml';
import type { L5XContent, L5XFBDContent } from '../../src/parsers/l5x/l5x-types';
import { parseController } from '../parse-controller';

const fixtureDirectory = join(__dirname, '../fixtures/l5x');
const read = (name: string) => readFileSync(join(fixtureDirectory, `${name}.L5X`), 'utf8');
const schemaUseModes = [
  'Invalid',
  'Context',
  'Create',
  'Target',
  'Update',
  'Delete',
  'Insert',
  'Append',
  'Redefine',
  'Reference',
  'Overwrite',
] as const;

function replaceBody(...bodies: string[]): string {
  return read('fbd-v35').replace(/<FBDContent[\s\S]*<\/FBDContent>/, bodies.join(''));
}

function body(onlineEditType?: string): string {
  return `<FBDContent SheetOrientation="Landscape"${
    onlineEditType === undefined ? '' : ` OnlineEditType="${onlineEditType}"`
  }><Sheet Number="1" /></FBDContent>`;
}

describe('L5X FBD compatibility boundary', () => {
  it('types every schema-declared FBD Use mode', () => {
    const bodies: L5XFBDContent[] = schemaUseModes.map((use) => ({
      '@_Use': use,
      '@_SheetOrientation': 'Landscape',
    }));

    expect(bodies.map((candidate) => candidate['@_Use'])).toEqual(schemaUseModes);
  });

  it.each([33, 34, 35])('accepts one untagged static FBD body in v%i', (major) => {
    const source = read(`fbd-v${major}`);
    const result = parseDocumentString(source, 'l5x');

    expect(result.success).toBe(true);
    expect(result.status).toBe('complete');
    const routine = result.data?.resources.find((resource) => resource.kind === 'routine');
    expect(routine?.data).toMatchObject({
      name: 'FBDLogic',
      type: 'FBD',
      rungs: [],
      fbd: { sheets: [{ number: { value: '1', source: 'declared' } }] },
    });
    expect(result.data?.fragments).toContainEqual(
      expect.objectContaining({
        path: `${routine?.sourcePath}/FBDContent[1]`,
        reason: 'source-representation',
      })
    );
  });

  it.each(['NoType', 'Original', 'PendingEdits', 'TestEdits', 'OrginalPending', 'LastType', 'FutureEditState'])(
    'shows a single body with the edit type %s',
    (state) => {
      const result = parseController(replaceBody(body(state)));
      expect(result.status).toBe('complete');
      expect(result.data?.programs[0].routines[0]).toMatchObject({
        fbd: { sheets: [{ number: { value: '1' } }] },
        editBodies: [{ onlineEditType: state }],
      });
    }
  );

  it('models repeated raw FBD bodies as the XML reader groups them', () => {
    const parsed = readXml(replaceBody(body(), body())).data!.xml as unknown as L5XContent;
    const programs = parsed.RSLogix5000Content.Controller.Programs?.Program;
    const program = Array.isArray(programs) ? programs[0] : programs;
    const routines = program?.Routines?.Routine;
    const routine = Array.isArray(routines) ? routines[0] : routines;
    const bodies: L5XFBDContent | L5XFBDContent[] | undefined = routine?.FBDContent;

    expect(bodies).toHaveLength(2);
  });

  it.each(['33', '34', '35'])('pins the v%s schema discrepancy for Function and GSV/SSV', (major) => {
    const schemaRoot = process.env.L5X_SCHEMA_DIR ?? join(__dirname, '../../../l5x-schema/schemas');
    const schema = readFileSync(join(schemaRoot, `l5x-v${major}.xsd`), 'utf8');

    expect(schema).toMatch(/name="FBDContent" type="FBDContentType"/);
    expect(schema).toMatch(/name="OnlineEditType" type="LangContOnlineEditEnum"/);
    expect(schema).toMatch(/name="GSV" type="FBD_GSVType"/);
    expect(schema).toMatch(/name="SSV" type="FBD_SSVType"/);
    expect(schema).not.toMatch(/name="Function"/);
  });
});
