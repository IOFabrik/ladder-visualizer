/** Logix names ignore letter case (IEC 61131-3). Two names are the same when their keys are equal. */
export const nameKey = <T extends string | undefined>(name: T): T => name?.toUpperCase() as T;

export const sameName = (left: string | undefined, right: string | undefined): boolean =>
  left === right || left?.length === right?.length && nameKey(left) === nameKey(right);

/** The only item of each name, by `nameKey`. A name that occurs more than once has no item. */
export function indexByName<T>(items: readonly T[], nameOf: (item: T) => string): ReadonlyMap<string, T | undefined> {
  const index = new Map<string, T | undefined>();
  for (const item of items) {
    const key = nameKey(nameOf(item));
    index.set(key, index.has(key) ? undefined : item);
  }
  return index;
}

// An unfinished comment or string keeps its case up to the end of the text.
const textOrNames = /\(\*[\s\S]*?(?:\*\)|$)|\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|'(?:\$[\s\S]|[^'$])*(?:'|$)|[^('/]+|[\s\S]/g;

/** Ladder or Structured Text that is equal when only the case of names differs. Strings and comments stay as written. */
export const logicKey = (text: string): string => /[('/]/.test(text)
  ? text.replace(textOrNames, part => /^(?:\(\*|\/[*/]|')/.test(part) ? part : nameKey(part)) : nameKey(text);

export const sameLogic = (left: string, right: string): boolean => left === right || logicKey(left) === logicKey(right);

interface ScheduledTask { readonly name: string; readonly scheduledProgramNames: readonly string[] }
/** Whether the task that a program declares is the only one that schedules it, exactly once. */
export function assignmentAgrees(
  program: { readonly name: string; readonly executingTaskName?: string },
  programs: readonly { readonly name: string }[], tasks: readonly ScheduledTask[],
): boolean {
  const schedules = tasks.flatMap(task => task.scheduledProgramNames.filter(name => sameName(name, program.name)).map(() => task));
  return schedules.length === 1 && sameName(schedules[0].name, program.executingTaskName)
    && programs.filter(item => sameName(item.name, program.name)).length === 1
    && tasks.filter(task => sameName(task.name, program.executingTaskName)).length === 1;
}
