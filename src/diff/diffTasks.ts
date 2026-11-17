import type { NormalizedTask } from '../types';
import type { CorrespondenceIssue, TaskDiff } from './types';
import { diffProperties, matchByKey } from './matching';

const TASK_PROPS = [
  'type', 'description', 'rate', 'priority', 'watchdog', 'disableUpdateOutputs',
  'inhibited', 'verified', 'class', 'event', 'scheduledProgramNames',
];

/** Match tasks by name and retain the execution order of scheduled programs. */
export function diffTasks(oldTasks: NormalizedTask[], newTasks: NormalizedTask[], correspondence: CorrespondenceIssue[]): TaskDiff[] {
  const { added, removed, matched, uncertain } = matchByKey(oldTasks, newTasks, (task) => task.name);
  for (const group of uncertain) correspondence.push({ collection: 'tasks', ...group });
  const diffs: TaskDiff[] = [];

  for (const task of added) {
    diffs.push({ name: task.name, kind: 'added', newTask: task });
  }
  for (const task of removed) {
    diffs.push({ name: task.name, kind: 'removed', oldTask: task });
  }
  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      TASK_PROPS,
    );
    if (propertyChanges.length > 0) {
      diffs.push({
        name: oldItem.name,
        kind: 'modified',
        propertyChanges,
        oldTask: oldItem,
        newTask: newItem,
      });
    }
  }
  return diffs;
}
