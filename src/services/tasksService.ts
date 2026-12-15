import { supabase } from '../lib/supabase';
import { PriorityLevel, Task } from '../types/tasks';
import { deriveTaskDisplayDates, getLocalDateString } from '../utils/taskDates';
import { clampText, INPUT_LIMITS } from '../utils/validation';

function logDevWarn(context: string, detail: unknown): void {
  if (import.meta.env.DEV) {
    console.warn(context, detail);
  }
}

interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  priority: PriorityLevel;
  category: string;
  start_date: string;
  due_date: string | null;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
}

function mapRowToTask(row: TaskRow): Task {
  const startDate = row.start_date || getLocalDateString();
  const dueDate = row.due_date ?? null;
  const { dateRange, dueDateStatus } = deriveTaskDisplayDates(startDate, dueDate);

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    priority: row.priority,
    category: row.category,
    startDate,
    dueDate,
    dateRange,
    dueDateStatus,
    isCompleted: row.is_completed,
    completedAt: row.completed_at ?? undefined,
    createdAt: row.created_at,
  };
}

function normalizeTaskPayload(task: Task, userId: string) {
  const startDate = task.startDate || getLocalDateString();
  const dueDate =
    task.dueDate && task.dueDate >= startDate ? task.dueDate : task.dueDate ? startDate : null;
  const isCompleted = Boolean(task.isCompleted);
  const completedAt = isCompleted
    ? task.completedAt || new Date().toISOString()
    : null;

  return {
    user_id: userId,
    title: clampText(task.title, INPUT_LIMITS.taskTitle) || 'Untitled Task',
    description: task.description?.trim()
      ? clampText(task.description, INPUT_LIMITS.taskDescription)
      : null,
    priority: task.priority,
    category: clampText(task.category || 'Projects', INPUT_LIMITS.category) || 'Projects',
    start_date: startDate,
    due_date: dueDate,
    is_completed: isCompleted,
    completed_at: completedAt,
  };
}

export async function fetchTasks(): Promise<Task[] | null> {
  try {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      logDevWarn('[tasksService] fetchTasks error:', error.message);
      return null;
    }

    return (data as TaskRow[]).map(mapRowToTask);
  } catch (err) {
    logDevWarn('[tasksService] fetchTasks exception:', err);
    return null;
  }
}

export async function createTask(task: Task, userId: string): Promise<Task | null> {
  try {
    const payload = normalizeTaskPayload(task, userId);
    const { data, error } = await supabase
      .from('tasks')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      logDevWarn('[tasksService] createTask error:', error.message);
      return null;
    }

    return mapRowToTask(data as TaskRow);
  } catch (err) {
    logDevWarn('[tasksService] createTask exception:', err);
    return null;
  }
}

export async function updateTask(task: Task, userId: string): Promise<void> {
  try {
    const payload = normalizeTaskPayload(task, userId);
    const { error } = await supabase
      .from('tasks')
      .update({
        title: payload.title,
        description: payload.description,
        priority: payload.priority,
        category: payload.category,
        start_date: payload.start_date,
        due_date: payload.due_date,
        is_completed: payload.is_completed,
        completed_at: payload.completed_at,
      })
      .eq('id', task.id)
      .eq('user_id', userId);

    if (error) {
      logDevWarn('[tasksService] updateTask error:', error.message);
    }
  } catch (err) {
    logDevWarn('[tasksService] updateTask exception:', err);
  }
}

export async function deleteTask(id: string, userId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      logDevWarn('[tasksService] deleteTask error:', error.message);
    }
  } catch (err) {
    logDevWarn('[tasksService] deleteTask exception:', err);
  }
}
