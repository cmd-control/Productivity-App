import { Habit, HabitInsightCard } from '../../types/habits';

export const INITIAL_HABITS: Habit[] = [
  {
    id: 'habit-1',
    name: 'Morning Meditation & Breathwork',
    description: '10 min box breathing & calm mindful focus',
    category: 'Mindfulness',
    frequency: { type: 'daily' },
    streak: 14,
    bestStreak: 21,
    completedToday: true,
    todayStatus: 'completed',
    timeOfDay: 'Morning',
    completedDates: ['2026-09-14', '2026-09-15'],
    createdAt: '2026-08-15T07:00:00.000Z'
  },
  {
    id: 'habit-2',
    name: 'Read 20 Pages of Book',
    description: 'Non-fiction reading before sleep',
    category: 'Reading',
    frequency: { type: 'daily' },
    streak: 8,
    bestStreak: 15,
    completedToday: false,
    todayStatus: 'pending',
    timeOfDay: 'Evening',
    completedDates: ['2026-09-14'],
    createdAt: '2026-08-20T08:00:00.000Z'
  },
  {
    id: 'habit-3',
    name: 'DSA Problem Solving',
    description: 'Solve 2 LeetCode / Codeforces algorithms',
    category: 'Engineering',
    frequency: { type: 'specific_days', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
    streak: 19,
    bestStreak: 25,
    completedToday: false,
    todayStatus: 'pending',
    timeOfDay: 'Afternoon',
    completedDates: ['2026-09-12', '2026-09-14'],
    createdAt: '2026-08-01T10:00:00.000Z'
  },
  {
    id: 'habit-4',
    name: 'Full Body Strength Workout',
    description: 'Calisthenics & core strength routine',
    category: 'Fitness',
    frequency: { type: 'specific_days', days: ['Mon', 'Wed', 'Fri'] },
    streak: 6,
    bestStreak: 12,
    completedToday: true,
    todayStatus: 'completed',
    timeOfDay: 'Morning',
    completedDates: ['2026-09-13', '2026-09-15'],
    createdAt: '2026-08-25T06:30:00.000Z'
  },
  {
    id: 'habit-5',
    name: 'Flute Practice & Melody Drill',
    description: 'Ragas & finger speed scale practice',
    category: 'Music',
    frequency: { type: 'weekly', targetDaysPerWeek: 4 },
    streak: 5,
    bestStreak: 9,
    completedToday: false,
    todayStatus: 'pending',
    timeOfDay: 'Evening',
    completedDates: ['2026-09-13', '2026-09-14'],
    createdAt: '2026-09-01T18:00:00.000Z'
  },
  {
    id: 'habit-6',
    name: 'Deep Work Block (90 min)',
    description: 'Zero notifications, high focus deep work',
    category: 'Focus',
    frequency: { type: 'specific_days', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
    streak: 22,
    bestStreak: 30,
    completedToday: true,
    todayStatus: 'completed',
    timeOfDay: 'Morning',
    completedDates: ['2026-09-11', '2026-09-12', '2026-09-15'],
    createdAt: '2026-07-20T09:00:00.000Z'
  }
];

export const INITIAL_HABIT_INSIGHTS: HabitInsightCard[] = [
  {
    id: 'habit-snapshot-1',
    categoryLabel: 'HABIT CADENCE',
    title: "Today's Discipline",
    completedCount: 3,
    totalCount: 6,
    percentageDone: 50,
    statusNote: '🔥 Best active streak: 22 days (Deep Work)'
  },
  {
    id: 'habit-snapshot-2',
    categoryLabel: 'WEEKLY STREAKS',
    title: 'Consistency Score',
    completedCount: 24,
    totalCount: 28,
    percentageDone: 86,
    statusNote: '92% adherence across Mon–Fri schedule'
  },
  {
    id: 'habit-snapshot-3',
    categoryLabel: 'ENERGY PEAK',
    title: 'Morning Momentum',
    completedCount: 3,
    totalCount: 3,
    percentageDone: 100,
    statusNote: 'All 3 morning rituals completed today'
  }
];
