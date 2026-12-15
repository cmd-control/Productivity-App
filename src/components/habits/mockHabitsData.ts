import { Habit } from '../../types/habits';
import { getLocalDateString } from '../../utils/taskDates';

export const INITIAL_HABITS: Habit[] = [
  {
    id: 'example-habit-1',
    name: 'Morning Focus Check-in',
    description: 'Example habit — tap to complete and start your streak.',
    category: 'Mindfulness',
    frequency: { type: 'daily' },
    startDate: getLocalDateString(),
    streak: 0,
    bestStreak: 0,
    completedToday: false,
    todayStatus: 'pending',
    completedDates: [],
    createdAt: new Date().toISOString(),
  },
];
