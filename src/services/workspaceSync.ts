import { Task } from '../types/tasks';
import { Habit } from '../types/habits';
import { Note } from '../types/notes';
import { INITIAL_TASKS } from '../components/tasks/mockData';
import { INITIAL_HABITS } from '../components/habits/mockHabitsData';
import { INITIAL_NOTES } from '../components/notes/mockNotesData';
import { getLocalDateString } from '../utils/taskDates';
import { storageFallback } from './storageFallback';
import * as tasksService from './tasksService';
import * as habitsService from './habitsService';
import * as notesService from './notesService';

export interface WorkspaceData {
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

/**
 * Loads tasks, habits, and notes from Supabase when available, seeding a brand-new
 * remote workspace once if empty, and falling back to localStorage when offline.
 */
export async function loadWorkspaceData(userId: string | null): Promise<WorkspaceData> {
  if (!userId) {
    return {
      tasks: storageFallback.getTasks(),
      habits: storageFallback.getHabits(),
      notes: storageFallback.getNotes(),
    };
  }

  const [remoteTasks, remoteHabits, remoteNotes] = await Promise.all([
    tasksService.fetchTasks(),
    habitsService.fetchHabits(),
    notesService.fetchNotes(),
  ]);

  if (remoteTasks === null || remoteHabits === null || remoteNotes === null) {
    return {
      tasks: storageFallback.getTasks(),
      habits: storageFallback.getHabits(),
      notes: storageFallback.getNotes(),
    };
  }

  // Seed initial demo data once for a brand-new remote workspace
  if (
    remoteTasks.length === 0 &&
    remoteHabits.length === 0 &&
    remoteNotes.length === 0 &&
    !storageFallback.hasSeededRemote()
  ) {
    const [seededTasks, seededHabits, seededNotes] = await Promise.all([
      Promise.all(INITIAL_TASKS.map((t) => tasksService.createTask(t, userId))),
      Promise.all(INITIAL_HABITS.map((h) => habitsService.createHabit(h, userId))),
      Promise.all(
        INITIAL_NOTES.map((n) =>
          notesService.createNote(
            { title: n.title, content: n.content, isPinned: n.isPinned },
            userId
          )
        )
      ),
    ]);

    storageFallback.markSeededRemote();

    const tasks = seededTasks.filter((t): t is Task => t !== null);
    const habits = seededHabits.filter((h): h is Habit => h !== null);
    const notes = seededNotes.filter((n): n is Note => n !== null);

    storageFallback.saveTasks(tasks);
    storageFallback.saveHabits(habits);
    storageFallback.saveNotes(notes);

    return { tasks, habits, notes };
  }

  storageFallback.saveTasks(remoteTasks);
  storageFallback.saveHabits(remoteHabits);
  storageFallback.saveNotes(remoteNotes);

  return {
    tasks: remoteTasks,
    habits: remoteHabits,
    notes: remoteNotes,
  };
}

/**
 * Syncs task array diffs (create, update, delete) to Supabase and reconciles
 * any client-generated temporary IDs with database UUIDs.
 */
export async function syncTaskDiff(
  prevTasks: Task[],
  nextTasks: Task[],
  userId: string,
  reconcileId: (tempId: string, realTask: Task) => void
): Promise<void> {
  const prevMap = new Map(prevTasks.map((t) => [t.id, t]));
  const nextMap = new Map(nextTasks.map((t) => [t.id, t]));

  // Created tasks
  for (const task of nextTasks) {
    if (!prevMap.has(task.id)) {
      const created = await tasksService.createTask(task, userId);
      if (created && created.id !== task.id) {
        reconcileId(task.id, created);
      }
    }
  }

  // Deleted tasks
  for (const prevTask of prevTasks) {
    if (!nextMap.has(prevTask.id) && isUuid(prevTask.id)) {
      await tasksService.deleteTask(prevTask.id, userId);
    }
  }

  // Updated tasks
  for (const nextTask of nextTasks) {
    const prevTask = prevMap.get(nextTask.id);
    if (!prevTask || !isUuid(nextTask.id)) continue;

    if (
      prevTask.title !== nextTask.title ||
      prevTask.description !== nextTask.description ||
      prevTask.priority !== nextTask.priority ||
      prevTask.category !== nextTask.category ||
      prevTask.startDate !== nextTask.startDate ||
      prevTask.dueDate !== nextTask.dueDate ||
      prevTask.isCompleted !== nextTask.isCompleted ||
      prevTask.completedAt !== nextTask.completedAt
    ) {
      await tasksService.updateTask(nextTask, userId);
    }
  }
}

/**
 * Syncs habit array diffs (create, update, completion toggle, delete) to Supabase
 * and reconciles any client-generated temporary IDs with database UUIDs.
 */
export async function syncHabitDiff(
  prevHabits: Habit[],
  nextHabits: Habit[],
  userId: string,
  reconcileId: (tempId: string, realHabit: Habit) => void
): Promise<void> {
  const prevMap = new Map(prevHabits.map((h) => [h.id, h]));
  const nextMap = new Map(nextHabits.map((h) => [h.id, h]));
  const todayStr = getLocalDateString();

  // Created habits
  for (const habit of nextHabits) {
    if (!prevMap.has(habit.id)) {
      const created = await habitsService.createHabit(habit, userId);
      if (created && created.id !== habit.id) {
        reconcileId(habit.id, created);
      }
    }
  }

  // Deleted habits
  for (const prevHabit of prevHabits) {
    if (!nextMap.has(prevHabit.id) && isUuid(prevHabit.id)) {
      await habitsService.deleteHabit(prevHabit.id, userId);
    }
  }

  // Updated habits & completion toggles
  for (const nextHabit of nextHabits) {
    const prevHabit = prevMap.get(nextHabit.id);
    if (!prevHabit || !isUuid(nextHabit.id)) continue;

    if (prevHabit.completedToday !== nextHabit.completedToday) {
      await habitsService.setHabitCompletion(
        nextHabit,
        todayStr,
        nextHabit.completedToday,
        userId
      );
    } else if (
      prevHabit.name !== nextHabit.name ||
      prevHabit.description !== nextHabit.description ||
      prevHabit.category !== nextHabit.category ||
      prevHabit.timeOfDay !== nextHabit.timeOfDay ||
      prevHabit.startDate !== nextHabit.startDate ||
      prevHabit.streak !== nextHabit.streak ||
      prevHabit.bestStreak !== nextHabit.bestStreak ||
      JSON.stringify(prevHabit.frequency) !== JSON.stringify(nextHabit.frequency)
    ) {
      await habitsService.updateHabit(nextHabit, userId);
    }
  }
}
