import type { L5XPen, L5XQuickWatchList, L5XTask, L5XTasks, L5XTrend } from './l5x-types';
import { ensureArray, extractText } from './l5x-types';
import type {
  NormalizedQuickWatchList, NormalizedTask, NormalizedTaskClass, NormalizedTaskType, NormalizedTrend,
  NormalizedTrendPen,
} from '../../types/normalized';
import { readFields, TASK_EVENT_FIELDS, TASK_FIELDS, TREND_FIELDS, TREND_PEN_FIELDS } from './fields';

export function normalizeTasks(tasks: L5XTasks | undefined): NormalizedTask[] {
  return ensureArray(tasks?.Task).map(normalizeTask);
}

export function normalizeTask(task: L5XTask): NormalizedTask {
  const typeMap: Record<L5XTask['@_Type'], NormalizedTaskType> = {
    CONTINUOUS: 'Continuous',
    PERIODIC: 'Periodic',
    EVENT: 'Event',
  };
  const taskClass = task['@_Class'];
  const normalizedClass: NormalizedTaskClass | undefined =
    taskClass === 'Standard' || taskClass === 'Safety' ? taskClass : undefined;
  return {
    ...readFields<NormalizedTask>(TASK_FIELDS, task),
    name: task['@_Name'],
    type: typeMap[task['@_Type']],
    description: extractText(task.Description),
    ...(normalizedClass !== undefined ? { class: normalizedClass } : {}),
    ...(task.EventInfo !== undefined ? { event: readFields<NonNullable<NormalizedTask['event']>>(TASK_EVENT_FIELDS, task.EventInfo) } : {}),
    scheduledProgramNames: ensureArray(task.ScheduledPrograms?.ScheduledProgram).map(
      (program) => program['@_Name']
    ),
  };
}

export function normalizeTrends(trends: L5XTrend | L5XTrend[] | undefined): NormalizedTrend[] {
  return ensureArray(trends).map(trend => ({
    ...readFields<NormalizedTrend>(TREND_FIELDS, trend),
    ...describe(trend),
    pens: ensureArray(trend.Pens?.Pen).map(pen => ({ ...readFields<NormalizedTrendPen>(TREND_PEN_FIELDS, pen), ...describe(pen) })),
  }));
}

function describe({ Description }: L5XTrend | L5XPen): { description?: string } {
  const description = extractText(Description);
  return description === undefined ? {} : { description };
}

export function normalizeQuickWatchLists(
  lists: L5XQuickWatchList | L5XQuickWatchList[] | undefined
): NormalizedQuickWatchList[] {
  return ensureArray(lists).map((list) => ({
    ...(list['@_Name'] !== undefined ? { name: list['@_Name'] } : {}),
    watchTags: ensureArray(list.WatchTag).map((tag) => ({
      ...(tag['@_Specifier'] !== undefined ? { specifier: tag['@_Specifier'] } : {}),
      ...(tag['@_Scope'] !== undefined ? { scope: tag['@_Scope'] } : {}),
    })),
  }));
}
