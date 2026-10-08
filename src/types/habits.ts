export type HabitFrequencyType = 'daily' | 'specific_days' | 'weekly';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type HabitCategory = string;

export interface HabitFrequency {
  type: HabitFrequencyType;
  days?: DayOfWeek[]; // for specific_days e.g. ['Mon', 'Wed', 'Fri']
  targetDaysPerWeek?: number; // optional for weekly
}

export type TodayHabitStatus = 'pending' | 'completed' | 'not_scheduled_today';

export interface Habit {
  id: string;
  name: string;
  description?: string;
  category: HabitCategory;
  frequency: HabitFrequency;
  startDate?: string;
  streak: number;
  bestStreak: number;
  completedToday: boolean;
  todayStatus: TodayHabitStatus;
  timeOfDay?: 'Morning' | 'Afternoon' | 'Evening' | 'Anytime';
  completedDates?: string[];
  createdAt: string;
}

export type HabitFilterType = 'all' | 'daily' | 'specific_days' | 'weekly' | 'completed' | 'pending';

export interface HabitInsightCard {
  id: string;
  categoryLabel: string;
  title: string;
  completedCount: number;
  totalCount: number;
  percentageDone: number;
  statusNote: string;
}
