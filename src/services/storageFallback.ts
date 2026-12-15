import { Task } from '../types/tasks';
import { Habit } from '../types/habits';
import { Note } from '../types/notes';
import { INITIAL_TASKS } from '../components/tasks/mockData';
import { INITIAL_HABITS } from '../components/habits/mockHabitsData';
import { INITIAL_NOTES } from '../components/notes/mockNotesData';

const STORAGE_KEYS = {
  tasks: 'productivity_app_tasks_v1',
  habits: 'productivity_app_habits_v1',
  notes: 'productivity_app_notes_v1',
  seeded: 'productivity_app_db_seeded_v1',
} as const;

function readJsonArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

export const storageFallback = {
  getTasks(): Task[] {
    return readJsonArray<Task>(STORAGE_KEYS.tasks, INITIAL_TASKS);
  },
  saveTasks(tasks: Task[]): void {
    writeJson(STORAGE_KEYS.tasks, tasks);
  },

  getHabits(): Habit[] {
    return readJsonArray<Habit>(STORAGE_KEYS.habits, INITIAL_HABITS);
  },
  saveHabits(habits: Habit[]): void {
    writeJson(STORAGE_KEYS.habits, habits);
  },

  getNotes(): Note[] {
    return readJsonArray<Note>(STORAGE_KEYS.notes, INITIAL_NOTES);
  },
  saveNotes(notes: Note[]): void {
    writeJson(STORAGE_KEYS.notes, notes);
  },

  hasSeededRemote(): boolean {
    try {
      return localStorage.getItem(STORAGE_KEYS.seeded) === 'true';
    } catch {
      return false;
    }
  },
  markSeededRemote(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.seeded, 'true');
    } catch {
      // Ignore storage errors
    }
  },
};
