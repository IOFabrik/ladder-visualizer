import type { NormalizedAOIProperties, NormalizedControllerProperties, NormalizedModule, NormalizedProgramProperties, NormalizedTask, PlcSourceElement } from '../../types';
import { normalizeAOIProperties, normalizeControllerProperties, normalizeModule, normalizeProgramProperties, normalizeTask } from '../l5x/l5x-to-normalized';
import { collectPropertyNumericWarnings } from '../l5x/l5x-property-warnings';
import { ensureArray, type L5XAddOnInstruction, type L5XContent, type L5XModule, type L5XProgram, type L5XTask } from '../l5x/l5x-types';
import type { XmlNode } from '../l5x/read-xml';
import type { ExplodedPreviewIndex, ExplodedPreviewPropertyEntry, ExplodedPreviewPropertyKind, VerifiedExplodedPreviewSource } from './index-exploded-preview';
import { indexPreviewEntries, type PreviewDiagnostic } from './inventory';
import { createPreviewOperation, PreviewOperationError, type PreviewOperationOptions } from './operation';
import { classifyPath } from './v2/layout';
import { projectSelectedHeader } from './selected-header';

export type ExplodedPreviewPropertyModel =
  | { readonly kind: 'controller'; readonly value: NormalizedControllerProperties }
  | { readonly kind: 'program'; readonly value: NormalizedProgramProperties }
  | { readonly kind: 'aoi'; readonly value: NormalizedAOIProperties }
  | { readonly kind: 'task'; readonly value: NormalizedTask }
  | { readonly kind: 'module'; readonly value: NormalizedModule };
export interface ExplodedPreviewTaskAssignmentContext {
  readonly available: boolean;
  readonly programs: readonly { readonly name: string; readonly executingTaskName?: string }[];
  readonly tasks: readonly { readonly name: string; readonly scheduledProgramNames: readonly string[] }[];
}
export interface ExplodedPreviewPropertyResult {
  readonly entry?: ExplodedPreviewPropertyEntry;
  readonly sourcePath?: string;
  readonly model?: ExplodedPreviewPropertyModel;
  /** Exact exported headers from this projection, never normalized defaults or original positions. */
  readonly sourceElements?: readonly PlcSourceElement[];
  readonly sourceElementPath?: string;
  readonly sourceIndexComplete?: false;
  readonly assignmentContext?: ExplodedPreviewTaskAssignmentContext;
  readonly diagnostics: readonly PreviewDiagnostic[];
}
export type LoadExplodedPreviewPropertiesOptions = PreviewOperationOptions;

const object = (value: unknown): value is XmlNode => typeof value === 'object' && value !== null && !Array.isArray(value);
const children = (node: XmlNode) => Object.keys(node).filter(name => !name.startsWith('@_') && !name.startsWith('#') && !name.startsWith('?'));
const roots: Record<ExplodedPreviewPropertyKind, string> = { controller: 'RSLogix5000Content', program: 'Program', aoi: 'AddOnInstructionDefinition', task: 'Task', module: 'Module' };
const propertyPaths: Record<ExplodedPreviewPropertyKind, readonly string[]> = {
  controller: ['Controller', 'Controller/Description'], program: ['Description'], aoi: ['Description', 'RevisionNote', 'AdditionalHelpText'],
  task: ['Description', 'EventInfo', 'ScheduledPrograms', 'ScheduledPrograms/ScheduledProgram'],
  module: ['Description', 'EKey', 'Ports', 'Ports/Port', 'Ports/Port/Bus', 'Communications', 'Communications/ConfigTag', 'Communications/Connections', 'Communications/Connections/Connection', 'Communications/Connections/Connection/InputTag', 'Communications/Connections/Connection/OutputTag'],
};
const textChildren: Readonly<Record<string, readonly string[]>> = {
  Description: ['Value', 'LocalizedDescription'], RevisionNote: ['Value', 'LocalizedRevisionNote'], AdditionalHelpText: ['Value', 'LocalizedDescription'],
  LocalizedDescription: ['Value'], LocalizedRevisionNote: ['Value'], Value: [],
};
const repeating = new Set(['Description', 'RevisionNote', 'AdditionalHelpText', 'Value', 'LocalizedDescription', 'LocalizedRevisionNote', 'ScheduledPrograms/ScheduledProgram', 'Ports/Port', 'Communications/Connections/Connection']);

/** Validate that a bridge response cannot normalize excluded bodies as empty property collections. */
function validProjection(node: unknown, kind: ExplodedPreviewPropertyKind, path = '', text = false): boolean {
  const name = path.slice(path.lastIndexOf('/') + 1);
  if (!object(node)) return name !== 'ScheduledProgram' && typeof node === 'string' && (text || node.trim() === '');
  if (!text && Object.entries(node).some(([key, value]) => key.startsWith('#') && String(value).trim())) return false;
  if (['InputTag', 'OutputTag'].includes(name) && Object.keys(node).some(key => key.startsWith('@_') && key !== '@_DataType')) return false;
  if (name === 'ScheduledProgram' && (typeof node['@_Name'] !== 'string' || !node['@_Name'].trim())) return false;
  return children(node).every(child => {
    const childPath = path ? `${path}/${child}` : child;
    const isText = text || ['Description', 'RevisionNote', 'AdditionalHelpText'].includes(child);
    if (!(text ? textChildren[name]?.includes(child) : propertyPaths[kind].includes(childPath))) return false;
    const values = ensureArray(node[child]);
    return (values.length <= 1 || repeating.has(text ? child : childPath)) && values.every(value => validProjection(value, kind, childPath, isText));
  });
}

function assignmentContext(index: ExplodedPreviewIndex, paths: readonly string[]): ExplodedPreviewTaskAssignmentContext {
  const entries = index.propertyEntries ?? [];
  const programs = entries.filter(entry => entry.kind === 'program');
  const tasks = index.tasks.map(task => ({ name: task.name, scheduledProgramNames: task.scheduledPrograms }));
  const taskPaths = paths.filter(path => classifyPath(path).entry.collection === 'Tasks');
  const programDirectories = new Set(paths.flatMap(path => {
    const owner = classifyPath(path).entry.owner;
    return owner?.kind === 'program' ? [owner.directory] : [];
  }));
  const contextPaths = new Set([...taskPaths, ...programs.map(program => program.sourcePath)]);
  const available = index.programs.every(program => program.nameAvailable !== false) && programs.every(program => !!program.attributes.Name)
    && [...programDirectories].every(directory => programs.some(program => program.sourcePath.slice(0, program.sourcePath.lastIndexOf('/')) === directory))
    && taskPaths.every(path => index.tasks.some(task => task.sourcePath === path))
    && !index.diagnostics.some(issue => contextPaths.has(issue.path)
      && (['INVALID_PREVIEW_METADATA', 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY', 'UNAVAILABLE_PREVIEW_TASK_CONTEXT'].includes(issue.code)
        || issue.code === 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY' && taskPaths.includes(issue.path)))
    && (tasks.length > 0 || programs.every(program => !program.attributes.ExecutingTaskName));
  return { available, programs: programs.map(program => ({ name: program.name, executingTaskName: program.attributes.ExecutingTaskName })), tasks };
}

function assignmentDiagnostics(entry: ExplodedPreviewPropertyEntry, context: ExplodedPreviewTaskAssignmentContext, diagnostics: PreviewDiagnostic[]): void {
  if (!context.available) {
    diagnostics.push({ code: 'UNAVAILABLE_PREVIEW_TASK_CONTEXT', path: entry.sourcePath, message: 'Task and program assignments could not be checked. Inspect the captured originals.' });
    return;
  }
  const task = context.tasks.find(task => task.name === entry.name);
  const relevant = new Set(entry.kind === 'program' ? [entry.name] : [
    ...(task?.scheduledProgramNames ?? []), ...context.programs.filter(program => program.executingTaskName === entry.name).map(program => program.name),
  ]);
  for (const program of context.programs.filter(program => {
    if (!relevant.has(program.name) || program.executingTaskName === undefined || context.tasks.length === 0) return false;
    const assignments = context.tasks.flatMap(task => task.scheduledProgramNames.filter(name => name === program.name).map(() => task.name));
    return assignments.length !== 1 || assignments[0] !== program.executingTaskName
      || context.programs.filter(item => item.name === program.name).length !== 1
      || context.tasks.filter(task => task.name === program.executingTaskName).length !== 1;
  })) {
    diagnostics.push({ code: 'INCONSISTENT_TASK_ASSIGNMENT', path: entry.sourcePath,
      message: `Program ${program.name} declares task ${program.executingTaskName}; its exported schedule does not uniquely agree.` });
  }
  if (entry.kind === 'task') for (const name of new Set(task?.scheduledProgramNames ?? [])) {
    if (!context.programs.some(program => program.name === name)) diagnostics.push({ code: 'MISSING_TASK_PROGRAM', path: entry.sourcePath, message: `Task ${entry.name} schedules missing program ${name}.` });
    const assignments = context.tasks.flatMap(task => task.scheduledProgramNames.filter(program => program === name).map(() => task.name));
    if (assignments.length > 1) diagnostics.push({ code: 'DUPLICATE_TASK_PROGRAM_REFERENCE', path: entry.sourcePath, message: `Program ${name} is scheduled more than once.` });
  }
}

/** Load supported properties from the same verified immutable capture as the index. */
export async function loadExplodedPreviewProperties(
  source: VerifiedExplodedPreviewSource, index: ExplodedPreviewIndex, selected: ExplodedPreviewPropertyEntry,
  options?: LoadExplodedPreviewPropertiesOptions,
): Promise<ExplodedPreviewPropertyResult> {
  const diagnostics: PreviewDiagnostic[] = [];
  const fail = (code: string, path: string, message: string) => diagnostics.push({ code, path, message });
  if (!index.available) {
    fail('UNAVAILABLE_PREVIEW_INDEX', '', 'A usable verified preview index is required to load properties.');
    return { diagnostics };
  }
  const matches = (index.propertyEntries ?? []).filter(entry => entry.kind === selected.kind && entry.name === selected.name && entry.sourcePath === selected.sourcePath);
  if (matches.length !== 1) {
    fail('UNKNOWN_PREVIEW_PROPERTIES', '', 'The selected property definition is absent or ambiguous in the preview index.');
    return { diagnostics };
  }
  const entry = matches[0], sourcePath = entry.sourcePath;
  const result = { entry, sourcePath, diagnostics };
  if (entry.kind === 'program' || entry.kind === 'aoi') {
    const owners = (entry.kind === 'program' ? index.programs : index.aois).filter(owner => owner.sourcePath === sourcePath);
    if (owners.length !== 1 || owners[0].nameAvailable === false || owners[0].name !== entry.name) {
      fail('UNAVAILABLE_PREVIEW_OWNER_IDENTITY', sourcePath, 'The definition has no available exported owner identity. Inspect its captured original.');
      return result;
    }
  }
  if (!entry.attributes.Name || entry.attributes.Name !== entry.name) {
    fail('UNAVAILABLE_PREVIEW_PROPERTY_IDENTITY', sourcePath, 'The definition has no available exported name. Inspect its captured original.');
    return result;
  }
  const operation = createPreviewOperation(options);
  const maxPropertyBytes = operation.limits.maxSelectedBytes;
  try {
    operation.checkFileCount(source.entries.length);
    const inventory = indexPreviewEntries(source.entries, operation);
    const file = inventory.entries.find(file => file.path === sourcePath);
    if (!file || !source.readXmlProperties) throw new Error('Property projection unavailable');
    const bytes = await operation.wait(() => source.readXmlProperties!(file.supplierPath, entry.kind, Math.min(maxPropertyBytes, operation.limits.maxSourceBytes)), sourcePath);
    if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > maxPropertyBytes) throw new Error('Invalid property projection length');
    operation.chargeBytes(bytes.length, sourcePath);
    const parsed = operation.decodeXml(new TextDecoder('utf-8', { fatal: true }).decode(bytes), sourcePath);
    if (!parsed.success || !parsed.data) { operation.check(sourcePath); throw new Error('Invalid property XML'); }
    if (parsed.data.sourceElements.some(element => element.name.includes(':') || Object.keys(element.attributes).some(name => name === 'xmlns' || name.startsWith('xmlns:')))) throw new Error('Namespaced property XML');
    const names = children(parsed.data.xml);
    if (names.length !== 1 || names[0] !== roots[entry.kind]) throw new Error('Wrong property root');
    const root = parsed.data.xml[names[0]];
    if (!object(root) || !validProjection(root, entry.kind)) throw new Error('Unavailable property content');
    const node = entry.kind === 'controller' ? root.Controller : root;
    const elementName = entry.kind === 'controller' ? 'Controller' : roots[entry.kind];
    const sourceElementPath = parsed.data.sourceElements.find(element => element.name === elementName)?.sourcePath;
    if (!object(node) || !projectSelectedHeader(parsed.data,node,sourceElementPath,{...entry.attributes,Name:entry.name},operation,sourcePath)) throw new Error('Property identity mismatch');
    let model: ExplodedPreviewPropertyModel;
    switch (entry.kind) {
      case 'controller': model = { kind: 'controller', value: normalizeControllerProperties(root as unknown as L5XContent['RSLogix5000Content']) }; break;
      case 'program': model = { kind: 'program', value: normalizeProgramProperties(node as unknown as L5XProgram) }; break;
      case 'aoi': model = { kind: 'aoi', value: normalizeAOIProperties(node as unknown as L5XAddOnInstruction) }; break;
      case 'task': model = { kind: 'task', value: normalizeTask(node as unknown as L5XTask) }; break;
      case 'module': model = { kind: 'module', value: normalizeModule(node as unknown as L5XModule, (index.propertyEntries ?? []).filter(item => item.kind === 'module').indexOf(entry)) }; break;
    }
    if (entry.kind === 'program' || entry.kind === 'task') for (const warning of collectPropertyNumericWarnings(entry.kind, node, sourcePath)) {
      diagnostics.push({ code: warning.code ?? 'PARTIAL_PREVIEW_PROPERTIES', path: sourcePath, message: warning.message });
    }
    const context = entry.kind === 'program' || entry.kind === 'task' ? assignmentContext(index, inventory.entries.map(entry => entry.path)) : undefined;
    if (context) assignmentDiagnostics(entry, context, diagnostics);
    operation.check(sourcePath);
    return { ...result, model, sourceElements: parsed.data.sourceElements, sourceElementPath, sourceIndexComplete: false, ...(context ? { assignmentContext: context } : {}) };
  } catch (error) {
    if (error instanceof PreviewOperationError) fail(error.issue.code ?? 'INVALID_PREVIEW_PROPERTIES', sourcePath, error.issue.message);
    else fail('UNREADABLE_PREVIEW_PROPERTIES', sourcePath, 'The selected definition could not supply supported properties. Inspect its captured original.');
    return result;
  } finally {
    operation.dispose();
  }
}
