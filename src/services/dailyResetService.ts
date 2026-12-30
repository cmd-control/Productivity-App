import { DayOfWeek, Habit, HabitFrequency, TodayHabitStatus } from '../types/habits';
import { Task } from '../types/tasks';
import {
  addDays,
  deriveTaskDisplayDates,
  getLocalDateString,
  getWeekStart,
  parseLocalDate,
} from '../utils/taskDates';

const RESET_STATE_STORAGE_KEY = 'kaizen_daily_reset_state_v1';
const JS_DAY_TO_LABEL: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export interface DailyResetState {
  lastProcessedDate: string | null;
  lastProcessedTimeZone: string | null;
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getDefaultStorage(): StorageAdapter | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    // Restricted environment
  }
  return null;
}

export function getLocalTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/**
 * Computes milliseconds until 12:00:00.050 AM on the next local calendar day.
 * Uses local calendar components rather than adding 86,400,000 ms so DST
 * 23-hour and 25-hour days are handled accurately.
 */
export function getMsUntilNextLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    50
  );
  return Math.max(250, nextMidnight.getTime() - now.getTime());
}

export function isHabitScheduledOnDate(
  frequency: HabitFrequency,
  dateStr: string
): boolean {
  if (frequency.type !== 'specific_days' || !frequency.days?.length) {
    return true;
  }
  const dayIndex = parseLocalDate(dateStr).getDay();
  const label = JS_DAY_TO_LABEL[dayIndex];
  return frequency.days.includes(label);
}

/**
 * Computes the active streak up to `todayStr` from `completedDates` without
 * penalizing today if today has not yet been completed, and without penalizing
 * non-scheduled days for `specific_days` habits.
 */
export function computeHabitStreakForDate(
  habit: Pick<Habit, 'frequency' | 'completedDates' | 'streak'>,
  todayStr: string
): number {
  const dates = Array.from(new Set(habit.completedDates ?? [])).sort();
  if (dates.length === 0) {
    return 0;
  }

  const dateSet = new Set(dates);
  const yesterdayStr = addDays(todayStr, -1);

  if (habit.frequency.type === 'daily') {
    let cursor = dateSet.has(todayStr) ? todayStr : yesterdayStr;
    if (!dateSet.has(cursor)) {
      return 0;
    }
    let streak = 0;
    while (dateSet.has(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  if (habit.frequency.type === 'specific_days') {
    const earliest = dates[0];
    let streak = 0;
    let cursor = todayStr;
    let guard = 0;

    if (dateSet.has(todayStr)) {
      streak += 1;
    }
    cursor = addDays(todayStr, -1);

    while (cursor >= earliest && guard < 3660) {
      guard += 1;
      if (isHabitScheduledOnDate(habit.frequency, cursor)) {
        if (dateSet.has(cursor)) {
          streak += 1;
        } else {
          break;
        }
      }
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  // Weekly habits: active if completed in current week or previous week
  const currentWeekStart = getWeekStart(todayStr);
  const prevWeekStart = addDays(currentWeekStart, -7);
  const latest = dates[dates.length - 1];
  if (latest < prevWeekStart) {
    return 0;
  }
  return dates.length;
}

/**
 * Idempotently reconciles all habits for `todayStr`:
 * - Preserves definitions, `completedDates`, and `bestStreak`.
 * - Resets `completedToday` and `todayStatus` according to `todayStr`.
 * - Updates `streak` if scheduled days were missed.
 */
export function reconcileHabitsForDate(
  habits: Habit[],
  todayStr: string
): { habits: Habit[]; changed: boolean } {
  let changed = false;

  const nextHabits = habits.map((habit) => {
    const completedDates = habit.completedDates ?? [];
    const completedToday = completedDates.includes(todayStr);
    const scheduledToday = isHabitScheduledOnDate(habit.frequency, todayStr);
    const todayStatus: TodayHabitStatus = completedToday
      ? 'completed'
      : scheduledToday
        ? 'pending'
        : 'not_scheduled_today';

    const nextStreak =
      completedDates.length > 0
        ? computeHabitStreakForDate(habit, todayStr)
        : 0;
    const nextBestStreak = Math.max(habit.bestStreak ?? 0, nextStreak);

    if (
      habit.completedToday !== completedToday ||
      habit.todayStatus !== todayStatus ||
      habit.streak !== nextStreak ||
      habit.bestStreak !== nextBestStreak
    ) {
      changed = true;
      return {
        ...habit,
        completedToday,
        todayStatus,
        streak: nextStreak,
        bestStreak: nextBestStreak,
      };
    }

    return habit;
  });

  return { habits: nextHabits, changed };
}

/**
 * Idempotently reconciles all tasks for `todayStr`:
 * - Preserves task definitions, schedules, completion status, and `completedAt` history.
 * - Recomputes `dateRange` and `dueDateStatus` for active tasks relative to `todayStr`.
 */
export function reconcileTasksForDate(
  tasks: Task[],
  todayStr: string
): { tasks: Task[]; changed: boolean } {
  let changed = false;

  const nextTasks = tasks.map((task) => {
    const derived = deriveTaskDisplayDates(task.startDate, task.dueDate, todayStr);
    const nextDueDateStatus = task.isCompleted ? undefined : derived.dueDateStatus;

    const statusChanged =
      JSON.stringify(task.dueDateStatus ?? null) !==
      JSON.stringify(nextDueDateStatus ?? null);
    const rangeChanged = task.dateRange !== derived.dateRange;

    if (statusChanged || rangeChanged) {
      changed = true;
      return {
        ...task,
        dateRange: derived.dateRange,
        dueDateStatus: nextDueDateStatus,
      };
    }

    return task;
  });

  return { tasks: nextTasks, changed };
}

export function readDailyResetState(
  storage: StorageAdapter | null = getDefaultStorage()
): DailyResetState {
  if (!storage) {
    return { lastProcessedDate: null, lastProcessedTimeZone: null };
  }
  try {
    const raw = storage.getItem(RESET_STATE_STORAGE_KEY);
    if (!raw) return { lastProcessedDate: null, lastProcessedTimeZone: null };
    const parsed = JSON.parse(raw) as Partial<DailyResetState>;
    return {
      lastProcessedDate:
        typeof parsed.lastProcessedDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastProcessedDate)
          ? parsed.lastProcessedDate
          : null,
      lastProcessedTimeZone:
        typeof parsed.lastProcessedTimeZone === 'string'
          ? parsed.lastProcessedTimeZone
          : null,
    };
  } catch {
    return { lastProcessedDate: null, lastProcessedTimeZone: null };
  }
}

export function writeDailyResetState(
  state: DailyResetState,
  storage: StorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(RESET_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export interface DailyResetResult {
  didReset: boolean;
  todayStr: string;
  timeZone: string;
  habits: Habit[];
  tasks: Task[];
  habitsChanged: boolean;
  tasksChanged: boolean;
}

/**
 * Idempotent daily reset entry point:
 * - Compares current local date & time zone against persisted state.
 * - Reconciles habits and tasks for `todayStr` without erasing history.
 * - Persists `lastProcessedDate` and `lastProcessedTimeZone`.
 */
export function runDailyReset(params: {
  habits: Habit[];
  tasks: Task[];
  now?: Date;
  timeZone?: string;
  storage?: StorageAdapter | null;
}): DailyResetResult {
  const now = params.now ?? new Date();
  const todayStr = getLocalDateString(now);
  const timeZone = params.timeZone ?? getLocalTimeZone();
  const storage = params.storage === undefined ? getDefaultStorage() : params.storage;

  const prevState = readDailyResetState(storage);
  const habitResult = reconcileHabitsForDate(params.habits, todayStr);
  const taskResult = reconcileTasksForDate(params.tasks, todayStr);

  const dateOrTzChanged =
    prevState.lastProcessedDate !== todayStr ||
    prevState.lastProcessedTimeZone !== timeZone;

  const didReset =
    dateOrTzChanged || habitResult.changed || taskResult.changed;

  if (dateOrTzChanged) {
    writeDailyResetState(
      { lastProcessedDate: todayStr, lastProcessedTimeZone: timeZone },
      storage
    );
  }

  return {
    didReset,
    todayStr,
    timeZone,
    habits: habitResult.habits,
    tasks: taskResult.tasks,
    habitsChanged: habitResult.changed,
    tasksChanged: taskResult.changed,
  };
}

/**
 * Schedules a single dynamic timer for the next local midnight and reschedules
 * automatically after each rollover. Returns a cleanup function.
 */
export function scheduleMidnightReset(onMidnight: () => void): () => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let cancelled = false;

  const arm = () => {
    if (cancelled) return;
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    const delay = getMsUntilNextLocalMidnight(new Date());
    timeoutId = setTimeout(() => {
      if (cancelled) return;
      onMidnight();
      arm();
    }, delay);
  };

  arm();

  return () => {
    cancelled = true;
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };
}
