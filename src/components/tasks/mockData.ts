import { Task, InsightCardData } from '../../types/tasks';
import { deriveTaskDisplayDates, getLocalDateString } from '../../utils/taskDates';

const todayStr = getLocalDateString();

export const INITIAL_TASKS: Task[] = [
  {
    id: 'example-task-1',
    title: 'Plan your top priority for today',
    description: 'Example task — tap to edit, complete, or delete.',
    priority: 'High',
    category: 'Personal',
    startDate: todayStr,
    dueDate: todayStr,
    ...deriveTaskDisplayDates(todayStr, todayStr, todayStr),
    isCompleted: false,
    createdAt: new Date().toISOString(),
  },
];

export const INSIGHT_CARDS: InsightCardData[] = [];
