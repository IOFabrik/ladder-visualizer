import { readFileSync } from 'node:fs';
import { indexExplodedPreview, type VerifiedExplodedPreviewSource } from '../../src';
import { parseController } from '../parse-controller';

export const root = 'RSLogix5000Content';
export const encode = (text: string) => new TextEncoder().encode(text);
export const fixture = (name: string) => readFileSync(new URL(`../fixtures/l5x/${name}.L5X`, import.meta.url), 'utf8');
export const oracle = (xml: string) => parseController(xml).data!;
export const opening = (xml: string) => xml.match(/^<[^>]+>/)![0];
export function element(xml: string, tag: string, name: string): string {
  const match = [...xml.matchAll(new RegExp(`<${tag}\\b[^>]*>`, 'g'))].find(item => item[0].includes(`Name="${name}"`));
  if (!match) throw new Error(`Missing ${tag} ${name}`);
  return match[0].endsWith('/>') ? match[0] : xml.slice(match.index!, xml.indexOf(`</${tag}>`, match.index!) + tag.length + 3);
}
export const ownerPath = (name: string, kind: 'program' | 'aoi' = 'program') => `${root}/${kind === 'program' ? 'Programs' : 'AddOnInstructionDefinitions'}/${name}/${name}.xml`;

type Projection = (path: string, kind: 'tag' | 'localTag' | 'parameter', name: string, maxBytes: number) => Promise<Uint8Array>;
export function preview(extra: Record<string, string>, revision = '35.00') {
  const files: Record<string, string> = {
    [`${root}/export-options.yaml`]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n',
    [`${root}/RSLogix5000Content.xml`]: `<RSLogix5000Content SoftwareRevision="${revision}"><Controller Name="Fixture" ProcessorType="1756-L73"><Tags/><Programs/><AddOnInstructionDefinitions/><DataTypes/><Modules/></Controller></RSLogix5000Content>`,
    ...extra,
  };
  const reads: string[] = [];
  const projections: { path: string; kind: string; name: string; maxBytes: number }[] = [];
  const owners = new Set(Object.keys(files).filter(path => /\/(Programs|AddOnInstructionDefinitions)\/([^/]+)\/\2\.xml$/.test(path)));
  const source: VerifiedExplodedPreviewSource & { readXmlDeclaration?: Projection } = {
    entries: Object.entries(files).map(([path, text]) => ({ path, sizeBytes: encode(text).length })),
    async readXmlHeader(path) { return encode(opening(files[path])); },
    async readXmlMetadata(path) {
      return encode(files[path].replace(/<(Data|DefaultData|ForceData|Description|Comments|Routines)\b[\s\S]*?<\/\1>/g, ''));
    },
    async readBytes(path, { offset, length }) {
      reads.push(path);
      if (owners.has(path)) throw new Error('A complete shared owner body was requested.');
      return encode(files[path]).slice(offset, offset + length);
    },
    async readXmlDeclaration(path, kind, name, maxBytes) {
      projections.push({ path, kind, name, maxBytes });
      const xml = files[path];
      const tag = kind === 'tag' ? 'Tag' : kind === 'localTag' ? 'LocalTag' : 'Parameter';
      const wrapper = kind === 'tag' ? 'Tags' : kind === 'localTag' ? 'LocalTags' : 'Parameters';
      const owner = opening(xml).match(/^<([^\s>]+)/)![1];
      return encode(`${opening(xml)}<${wrapper}>${element(xml, tag, name)}</${wrapper}></${owner}>`);
    },
  };
  return { source, reads, projections, files };
}

export async function indexed(extra: Record<string, string>, revision?: string) {
  const input = preview(extra, revision);
  const index = await indexExplodedPreview(input.source);
  if (!index.available) throw new Error(JSON.stringify(index.diagnostics));
  input.reads.length = 0;
  input.projections.length = 0;
  return { ...input, index };
}
