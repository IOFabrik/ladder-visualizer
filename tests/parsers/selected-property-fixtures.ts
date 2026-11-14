import { SaxesParser } from 'saxes';
import { indexExplodedPreview, type VerifiedExplodedPreviewSource } from '../../src';
import { element, encode, oracle, root } from './selected-declaration-fixtures';

export type PropertyKind = 'controller' | 'program' | 'aoi' | 'task' | 'module';
const rootNames = { controller: 'RSLogix5000Content', program: 'Program', aoi: 'AddOnInstructionDefinition', task: 'Task', module: 'Module' };
const paths: Record<PropertyKind, string[]> = {
  controller: ['Controller', 'Controller/Description'], program: ['Description'],
  aoi: ['Description', 'RevisionNote', 'AdditionalHelpText'],
  task: ['Description', 'EventInfo', 'ScheduledPrograms', 'ScheduledPrograms/ScheduledProgram'],
  module: ['Description', 'EKey', 'Ports', 'Ports/Port', 'Ports/Port/Bus', 'Communications', 'Communications/ConfigTag', 'Communications/Connections', 'Communications/Connections/Connection', 'Communications/Connections/Connection/InputTag', 'Communications/Connections/Connection/OutputTag'],
};
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export function projectProperties(xml: string, kind: PropertyKind): string {
  const parser = new SaxesParser({ xmlns: false });
  const frames: { path: string; retained: boolean; text: boolean; name: string }[] = [];
  let output = '';
  parser.on('opentag', tag => {
    const parent = frames.at(-1);
    const path = !parent ? '' : parent.path ? `${parent.path}/${tag.name}` : tag.name;
    const text = !!parent?.text || ['Description', 'RevisionNote', 'AdditionalHelpText'].includes(tag.name);
    const retained = !parent || parent.retained && (parent.text || paths[kind].includes(path));
    frames.push({ path, retained, text, name: tag.name });
    if (retained) output += `<${tag.name}${Object.entries(tag.attributes).filter(([name]) => !['InputTag', 'OutputTag'].includes(tag.name) || name === 'DataType').map(([name, value]) => ` ${name}="${escape(String(value))}"`).join('')}>`;
  });
  parser.on('text', text => { if (frames.at(-1)?.retained && frames.at(-1)?.text) output += escape(text); });
  parser.on('cdata', text => { if (frames.at(-1)?.retained && frames.at(-1)?.text) output += `<![CDATA[${text}]]>`; });
  parser.on('closetag', () => { const frame = frames.pop()!; if (frame.retained) output += `</${frame.name}>`; });
  parser.write(xml).close();
  return output;
}

export function propertyPreview(xml: string, extra: Record<string, string> = {}) {
  const expected = oracle(xml);
  const skeleton = xml.replace(/<(Tags|Programs|Tasks|AddOnInstructionDefinitions|Modules|DataTypes)\b[\s\S]*?<\/\1>/g, '').replace(/<(Tags|Programs|Tasks|AddOnInstructionDefinitions|Modules|DataTypes)\b[^>]*\/>/g, '');
  const files: Record<string, string> = {
    [`${root}/export-options.yaml`]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n',
    [`${root}/RSLogix5000Content.xml`]: skeleton,
    ...Object.fromEntries(expected.programs.map(program => [`${root}/Programs/${program.name}/${program.name}.xml`, element(xml, 'Program', program.name)])),
    ...Object.fromEntries(expected.aois.map(aoi => [`${root}/AddOnInstructionDefinitions/${aoi.name}/${aoi.name}.xml`, element(xml, 'AddOnInstructionDefinition', aoi.name)])),
    ...Object.fromEntries(expected.tasks.map(task => [`${root}/Tasks/${task.name}.xml`, element(xml, 'Task', task.name)])),
    ...Object.fromEntries(expected.modules.map(module => [`${root}/Modules/${module.name}.xml`, element(xml, 'Module', module.name)])),
    ...extra,
  };
  const reads: string[] = [];
  const projections: { path: string; kind: string; maxBytes: number }[] = [];
  const source: VerifiedExplodedPreviewSource & { readXmlProperties?: (path: string, kind: PropertyKind, maxBytes: number) => Promise<Uint8Array> } = {
    entries: Object.entries(files).map(([path, text]) => ({ path, sizeBytes: encode(text).length })),
    async readXmlHeader(path) { return encode(files[path].replace(/^<\?xml[^>]*>\s*/, '').match(/^<[^>]+>/)![0]); },
    async readXmlMetadata(path) { return encode(files[path].replace(/<(Data|DefaultData|ForceData|Description|Comments|Routines|RevisionNote|AdditionalHelpText)\b[\s\S]*?<\/\1>/g, '')); },
    async readBytes(path, { offset, length }) {
      reads.push(path);
      const boundedControllerHeader = path.endsWith('/RSLogix5000Content.xml') && length <= 256 && offset + length <= 16 * 1024;
      if (!path.endsWith('export-options.yaml') && !boundedControllerHeader) throw new Error('A complete original was requested for typed properties.');
      return encode(files[path]).slice(offset, offset + length);
    },
    async readXmlProperties(path, kind, maxBytes) {
      projections.push({ path, kind, maxBytes });
      const projected = projectProperties(files[path], kind);
      if (!projected.startsWith(`<${rootNames[kind]}`)) throw new Error('Wrong fixture property root');
      return encode(projected);
    },
  };
  return { source, reads, projections, files, expected };
}

export async function indexedProperties(xml: string, extra?: Record<string, string>) {
  const input = propertyPreview(xml, extra);
  const index = await indexExplodedPreview(input.source);
  if (!index.available) throw new Error(JSON.stringify(index.diagnostics));
  input.reads.length = 0;
  return { ...input, index };
}
