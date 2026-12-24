import {
  FBDDiagram, loadExplodedPreviewDeclaration, loadExplodedPreviewProperties, loadExplodedPreviewRoutine,
  RawRoutineViewer, SourceAttributeInspector, StructuredTextViewer, TagTable, VirtualizedLadderDiagram,
} from '../src';
import type { InstructionContext, NormalizedRoutine, NormalizedTag, PreviewDiagnostic } from '../src';
import type { Item } from './ItemView';
import type { FileProject, FolderProject, Project } from './project';

const fill = { width: '100%', height: '100%' };

export function RoutineView({ routine, instructionContext }: { routine: NormalizedRoutine; instructionContext?: InstructionContext }) {
  if (routine.type === 'RLL') return <VirtualizedLadderDiagram routine={routine} instructionContext={instructionContext} style={fill} />;
  if (routine.type === 'ST') return <StructuredTextViewer routine={routine} style={fill} />;
  if (routine.type === 'FBD' && routine.fbd) return <FBDDiagram body={routine.fbd} width="100%" height="100%" showControls />;
  return <RawRoutineViewer routine={routine} style={fill} />;
}

export function projectItems(project: Project): Item[] {
  return project.kind === 'file' ? fileItems(project) : folderItems(project);
}

function fileItems({ document, instructionContext }: FileProject): Item[] {
  const owners = new Map(document.resources.map(resource => [resource.id, resource]));
  const controller = document.resources.find(resource => resource.kind === 'controller');
  const dataTypes = controller?.kind === 'controller' ? controller.data.dataTypeCatalog : undefined;
  const tags = (id: string, name: string, values: NormalizedTag[]): Item[] => values.length
    ? [{ id: `${id}/tags`, group: 'Tags', name, load: async () => <TagTable tags={values} dataTypes={dataTypes} /> }] : [];
  return document.resources.flatMap((resource): Item[] => {
    if (resource.kind === 'rung' || resource.kind === 'tag') return [];
    const { id, data } = resource;
    if (resource.kind === 'routine') {
      const owner = owners.get(resource.ownerId ?? '');
      const ownerName = owner?.kind === 'program' || owner?.kind === 'aoi' ? `${owner.data.name} / ` : '';
      return [{ id, group: 'Routines', name: `${ownerName}${resource.data.name}`,
        load: async () => <RoutineView routine={resource.data} instructionContext={instructionContext} /> }];
    }
    return [
      { id, group: 'Properties', name: `${data.name} (${resource.kind})`,
        load: async () => <SourceAttributeInspector document={document} value={data} /> },
      ...(resource.kind === 'controller' ? tags(id, 'Controller tags', resource.data.tags)
        : resource.kind === 'program' ? tags(id, `${data.name} tags`, resource.data.tags) : []),
    ];
  });
}

function folderItems({ source, index }: FolderProject): Item[] {
  const unavailable = (issues: readonly PreviewDiagnostic[]) =>
    new Error(issues.map(issue => `${issue.path}: ${issue.message}`).join('\n') || 'This item is unavailable.');
  return [
    ...[...index.programs, ...index.aois].flatMap(owner => owner.routines.map((routine): Item => ({
      id: routine.id, group: 'Routines', name: `${owner.name} / ${routine.name}`, load: async signal => {
        const result = await loadExplodedPreviewRoutine(source, index, routine.id, { signal });
        if (!result.routine) throw unavailable(result.diagnostics);
        return <RoutineView routine={result.routine} instructionContext={result.instructionContext} />;
      },
    }))),
    ...index.declarations.map((entry, position): Item => ({
      id: `declaration-${position}`, group: 'Declarations', name: `${entry.name} (${entry.kind})`, load: async signal => {
        const result = await loadExplodedPreviewDeclaration(source, index, entry, { signal });
        if (!result.model) throw unavailable(result.diagnostics);
        return result.model.kind === 'tag' ? <TagTable tags={[result.model.value]} dataTypes={result.dataTypeCatalog} />
          : <SourceAttributeInspector sourceElements={result.sourceElements} initialPath={result.sourceElementPath} value={result.model.value} />;
      },
    })),
    ...(index.propertyEntries ?? []).map((entry, position): Item => ({
      id: `properties-${position}`, group: 'Properties', name: `${entry.name} (${entry.kind})`, load: async signal => {
        const result = await loadExplodedPreviewProperties(source, index, entry, { signal });
        if (!result.model) throw unavailable(result.diagnostics);
        return <SourceAttributeInspector sourceElements={result.sourceElements} initialPath={result.sourceElementPath} value={result.model.value} />;
      },
    })),
  ];
}
