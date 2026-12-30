import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMsUntilNextLocalMidnight,
  reconcileHabitsForDate,
  reconcileTasksForDate,
  readDailyResetState,
  runDailyReset,
  scheduleMidnightReset,
  StorageAdapter,
} from './dailyResetService';
import { Habit } from '../types/habits';
import { Task } from '../types/tasks';

function createMemoryStorage(initial: Record<string, string> = {}): StorageAdapter {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit-1',
    name: 'Morning Walk',
    category: 'Fitness',
    frequency: { type: 'daily' },
    startDate: '2026-12-01',
    streak: 3,
    bestStreak: 5,
    completedToday: true,
    todayStatus: 'completed',
    completedDates: ['2026-12-27', '2026-12-28', '2026-12-29'],
    createdAt: '2026-12-01T08:00:00.000Z',
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    title: 'Submit Report',
    priority: 'High',
    category: 'Work',
    startDate: '2026-12-28',
    dueDate: '2026-12-29',
    dateRange: 'Dec 28 → Dec 29',
    isCompleted: false,
    dueDateStatus: {
      type: 'due-today',
      label: 'Due today',
      sublabel: 'Action required',
    },
    createdAt: '2026-12-28T09:00:00.000Z',
    ...overrides,
  };
}

test('midnight rollover resets today habit state while preserving history and updating active task status', () => {
  const storage = createMemoryStorage();

  // Day 1: 2026-12-29 at 23:59:30 local
  const beforeMidnight = new Date(2026, 11, 29, 23, 59, 30, 0);
  const day1Result = runDailyReset({
    habits: [makeHabit()],
    tasks: [makeTask()],
    now: beforeMidnight,
    timeZone: 'Asia/Kolkata',
    storage,
  });

  assert.equal(day1Result.habits[0].completedToday, true);
  assert.equal(day1Result.habits[0].todayStatus, 'completed');
  assert.equal(day1Result.habits[0].streak, 3);
  assert.equal(day1Result.tasks[0].dueDateStatus?.type, 'due-today');

  // Day 2: 2026-12-30 at 00:00:01 local
  const afterMidnight = new Date(2026, 11, 30, 0, 0, 1, 0);
  const day2Result = runDailyReset({
    habits: day1Result.habits,
    tasks: day1Result.tasks,
    now: afterMidnight,
    timeZone: 'Asia/Kolkata',
    storage,
  });

  assert.equal(day2Result.didReset, true);
  assert.equal(day2Result.habitsChanged, true);
  assert.equal(day2Result.tasksChanged, true);
  assert.equal(day2Result.habits[0].completedToday, false);
  assert.equal(day2Result.habits[0].todayStatus, 'pending');
  // Streak stays 3 because yesterday (Dec 29) was completed; bestStreak & history preserved
  assert.equal(day2Result.habits[0].streak, 3);
  assert.equal(day2Result.habits[0].bestStreak, 5);
  assert.deepEqual(day2Result.habits[0].completedDates, [
    '2026-12-27',
    '2026-12-28',
    '2026-12-29',
  ]);
  // Task due Dec 29 is now overdue by 1 day on Dec 30
  assert.equal(day2Result.tasks[0].dueDateStatus?.type, 'overdue');
  assert.equal(day2Result.tasks[0].dueDateStatus?.sublabel, 'Overdue by 1 day');
});

test('idempotency: repeated resets on the same local day do not modify state or erase history', () => {
  const storage = createMemoryStorage();
  const now = new Date(2026, 11, 30, 9, 15, 0, 0);
  const habit = makeHabit({
    completedToday: false,
    todayStatus: 'pending',
    completedDates: ['2026-12-29', '2026-12-30'],
  });
  const completedTask = makeTask({
    isCompleted: true,
    completedAt: '2026-12-29T18:00:00.000Z',
    dueDateStatus: undefined,
  });

  const first = runDailyReset({
    habits: [habit],
    tasks: [completedTask],
    now,
    timeZone: 'America/New_York',
    storage,
  });
  assert.equal(first.didReset, true);
  assert.equal(first.habits[0].completedToday, true);
  assert.equal(first.tasks[0].isCompleted, true);
  assert.equal(first.tasks[0].completedAt, '2026-12-29T18:00:00.000Z');

  const second = runDailyReset({
    habits: first.habits,
    tasks: first.tasks,
    now: new Date(2026, 11, 30, 14, 30, 0, 0),
    timeZone: 'America/New_York',
    storage,
  });
  assert.equal(second.didReset, false);
  assert.equal(second.habitsChanged, false);
  assert.equal(second.tasksChanged, false);
  assert.deepEqual(second.habits[0].completedDates, ['2026-12-29', '2026-12-30']);
});

test('missed days after sleep/offline resets broken daily streak while preserving bestStreak and history', () => {
  const storage = createMemoryStorage({
    kaizen_daily_reset_state_v1: JSON.stringify({
      lastProcessedDate: '2026-12-26',
      lastProcessedTimeZone: 'UTC',
    }),
  });

  const habit = makeHabit({
    streak: 4,
    bestStreak: 7,
    completedToday: true,
    todayStatus: 'completed',
    completedDates: ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'],
  });

  // App resumes 4 days later on 2026-12-30
  const result = runDailyReset({
    habits: [habit],
    tasks: [],
    now: new Date(2026, 11, 30, 10, 0, 0, 0),
    timeZone: 'UTC',
    storage,
  });

  assert.equal(result.didReset, true);
  assert.equal(result.habits[0].completedToday, false);
  assert.equal(result.habits[0].todayStatus, 'pending');
  assert.equal(result.habits[0].streak, 0);
  assert.equal(result.habits[0].bestStreak, 7);
  assert.equal(result.habits[0].completedDates?.length, 4);
  assert.equal(readDailyResetState(storage).lastProcessedDate, '2026-12-30');
});

test('specific_days habit marks non-scheduled days as not_scheduled_today and keeps streak intact', () => {
  // 2026-12-28 is Monday, 2026-12-29 is Tuesday, 2026-12-30 is Wednesday
  const habit = makeHabit({
    frequency: { type: 'specific_days', days: ['Mon', 'Wed', 'Fri'] },
    streak: 1,
    bestStreak: 3,
    completedToday: true,
    todayStatus: 'completed',
    completedDates: ['2026-12-28'],
  });

  const tuesday = reconcileHabitsForDate([habit], '2026-12-29');
  assert.equal(tuesday.habits[0].completedToday, false);
  assert.equal(tuesday.habits[0].todayStatus, 'not_scheduled_today');
  assert.equal(tuesday.habits[0].streak, 1);

  const wednesday = reconcileHabitsForDate(tuesday.habits, '2026-12-30');
  assert.equal(wednesday.habits[0].completedToday, false);
  assert.equal(wednesday.habits[0].todayStatus, 'pending');
  assert.equal(wednesday.habits[0].streak, 1);
});

test('time-zone change triggers state update and persists new time zone', () => {
  const storage = createMemoryStorage();
  const habit = makeHabit({
    completedDates: ['2026-12-29'],
  });

  const beforeTravel = runDailyReset({
    habits: [habit],
    tasks: [],
    now: new Date(2026, 11, 29, 22, 0, 0, 0),
    timeZone: 'America/Los_Angeles',
    storage,
  });
  assert.equal(beforeTravel.habits[0].completedToday, true);

  const afterTravel = runDailyReset({
    habits: beforeTravel.habits,
    tasks: [],
    now: new Date(2026, 11, 30, 6, 0, 0, 0),
    timeZone: 'Europe/London',
    storage,
  });
  assert.equal(afterTravel.didReset, true);
  assert.equal(afterTravel.habits[0].completedToday, false);
  assert.equal(readDailyResetState(storage).lastProcessedTimeZone, 'Europe/London');
});

test('getMsUntilNextLocalMidnight targets exact next local midnight rather than fixed 24h', () => {
  // 23:59:00.000 -> ~60,050 ms until 00:00:00.050
  const almostMidnight = new Date(2026, 2, 8, 23, 59, 0, 0);
  const ms = getMsUntilNextLocalMidnight(almostMidnight);
  assert.equal(ms, 60_050);

  // Also verify reconciliation across March 8 -> March 9 (US DST spring-forward date)
  const task = makeTask({
    startDate: '2026-03-07',
    dueDate: '2026-03-08',
    dateRange: 'Mar 7 → Mar 8',
  });
  const dstNextDay = reconcileTasksForDate([task], '2026-03-09');
  assert.equal(dstNextDay.tasks[0].dueDateStatus?.type, 'overdue');
  assert.equal(dstNextDay.tasks[0].dueDateStatus?.sublabel, 'Overdue by 1 day');
});

test('scheduleMidnightReset arms a single timer and cleans up cleanly', () => {
  let calls = 0;
  const cancel = scheduleMidnightReset(() => {
    calls += 1;
  });
  cancel();
  assert.equal(calls, 0);
});
