/** Actual indexed program/task headers needed to establish schedule ownership. */
export interface ProgramTaskAssignment { readonly name: string; readonly executingTaskName?: string }
export interface TaskSchedule { readonly name: string; readonly scheduledProgramNames: readonly string[] }
export interface TaskAssignmentContext {
  readonly available: boolean;
  readonly programs: readonly ProgramTaskAssignment[];
  readonly tasks: readonly TaskSchedule[];
}

/** Only an unambiguous, matching declaration is context for its task schedule. */
export function taskOwnsProgramDeclaration(program: ProgramTaskAssignment, programs: readonly ProgramTaskAssignment[], tasks: readonly TaskSchedule[]): boolean {
  if (!program.executingTaskName || programs.filter(item => item.name === program.name).length !== 1) return false;
  const references = tasks.flatMap(task => task.scheduledProgramNames.filter(name => name === program.name).map(() => task));
  return references.length === 1 && references[0].name === program.executingTaskName
    && tasks.filter(task => task.name === program.executingTaskName).length === 1;
}

/** Preserve the existing document-comparison assignment coverage rule. */
export function inconsistentTaskAssignments(programs: readonly ProgramTaskAssignment[], tasks: readonly TaskSchedule[]): readonly ProgramTaskAssignment[] {
  if (tasks.length === 0) return [];
  return programs.filter(program => {
    if (program.executingTaskName === undefined) return false;
    const assignments = tasks.flatMap(task => task.scheduledProgramNames.filter(name => name === program.name).map(() => task.name));
    return assignments.length !== 1 || assignments[0] !== program.executingTaskName
      || programs.filter(item => item.name === program.name).length !== 1
      || tasks.filter(task => task.name === program.executingTaskName).length !== 1;
  });
}
