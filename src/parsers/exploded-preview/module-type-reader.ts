import type { NormalizedDataType } from '../../types';
import { createModuleDataTypeCatalog } from '../l5x/l5x-to-normalized';
import type { L5XModule } from '../l5x/l5x-types';
import type { ExplodedPreviewDeclaration, VerifiedExplodedPreviewSource } from './index-exploded-preview';
import type { PreviewDiagnostic, PreviewSourceEntry } from './inventory';
import { PreviewOperationError, type PreviewOperation } from './operation';
import { readModuleSchema } from './module-schema';
import { readXmlFile, type XmlAssemblyState } from './v2/shared/read-xml-collection';

/** One selected operation shares bounded schema reads across all required module type providers. */
export function createModuleTypeReader(
  source: VerifiedExplodedPreviewSource, inventory: ReadonlyMap<string, PreviewSourceEntry & {supplierPath:string}>,
  operation: PreviewOperation, diagnostics: PreviewDiagnostic[],
  indexedDeclarations: readonly ExplodedPreviewDeclaration[],
): (declarations: readonly ExplodedPreviewDeclaration[]) => Promise<readonly NormalizedDataType[]> {
  const bytesByPath = new Map<string, Uint8Array>();
  const state: XmlAssemblyState = {diagnostics, files:new Map(), origins:new Map()};
  const snapshot = {operation, readRaw:(path:string) => bytesByPath.get(path)};
  const fail = (code:string, path:string, message:string) => diagnostics.push({code,path,message});
  const moduleRoots = new Map<string, L5XModule | undefined>();
  const moduleCatalogs = new Map<string, readonly NormalizedDataType[]>();
  const readModuleRoot = async (declaration: ExplodedPreviewDeclaration): Promise<L5XModule | undefined> => {
    const path = declaration.sourcePath;
    if (moduleRoots.has(path)) return moduleRoots.get(path);
    moduleRoots.set(path, undefined);
    const entry = inventory.get(path);
    if (!entry || !declaration.moduleTag) return undefined;
    try {
      bytesByPath.set(path, await readModuleSchema(source, entry, operation));
      const detail = readXmlFile(snapshot, path, state, 3);
      const module = detail?.grouped as L5XModule | undefined;
      if (detail?.name !== 'Module' || module?.['@_Name'] !== declaration.moduleTag.moduleName) throw new Error('The module schema does not match its declaration.');
      moduleRoots.set(path, module);
      return module;
    } catch (error) {
      if (error instanceof PreviewOperationError) throw error;
      fail('INVALID_PREVIEW_MODULE_SCHEMA', path, 'The module member schema could not be read.');
      return undefined;
    } finally {
      bytesByPath.delete(path);
      state.files.delete(path);
      state.origins.clear();
    }
  };
  const readModuleTypes = async (declarations: readonly ExplodedPreviewDeclaration[]): Promise<readonly NormalizedDataType[]> => {
    const providers = [...new Map(declarations.map(item => [item.sourcePath, item])).values()]
      .sort((left, right) => left.sourcePath < right.sourcePath ? -1 : left.sourcePath > right.sourcePath ? 1 : 0);
    const key = providers.map(item => item.sourcePath).join('\0');
    const cached = moduleCatalogs.get(key);
    if (cached) return cached;
    moduleCatalogs.set(key, []);
    const modules: L5XModule[] = [];
    const unavailableProviders = new Set<string>();
    for (const provider of providers) {
      const module = await readModuleRoot(provider);
      if (module) modules.push(module);
      else unavailableProviders.add(provider.sourcePath);
    }
    const unavailableTypes = new Set(indexedDeclarations.flatMap(declaration =>
      declaration.moduleTag && declaration.dataType && unavailableProviders.has(declaration.sourcePath)
        ? [declaration.dataType.toUpperCase()] : []));
    // Normalize all matching providers together so ordinary tag types preserve
    // the eager catalog's merge and conflict rules, including nested types.
    // A failed provider only withholds the types it could supply; unrelated
    // successful providers retain their member definitions.
    const inferred = createModuleDataTypeCatalog(modules).filter(type => !unavailableTypes.has(type.name.toUpperCase()));
    moduleCatalogs.set(key, inferred);
    return inferred;
  };
  return readModuleTypes;
}
