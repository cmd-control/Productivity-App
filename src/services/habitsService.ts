import { supabase } from '../lib/supabase';
import { DayOfWeek, Habit, HabitFrequency, TodayHabitStatus } from '../types/habits';
import { getLocalDateString } from '../utils/taskDates';
import { clampText, INPUT_LIMITS } from '../utils/validation';

function logDevWarn(context: string, detail: unknown): void {
  if (import.meta.env.DEV) {
    console.warn(context, detail);
  }
}

interface HabitRow {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  category: string;
  frequency: HabitFrequency;
  start_date: string;
  current_streak: number;
  best_streak: number;
  time_of_day: 'Morning' | 'Afternoon' | 'Evening' | 'Anytime' | null;
  created_at: string;
}

interface HabitLogRow {
  habit_id: string;
  completed_date: string;
}

const JS_DAY_TO_LABEL: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isHabitScheduledToday(frequency: HabitFrequency): boolean {
  if (frequency.type !== 'specific_days' || !frequency.days?.length) {
    return true;
  }
  const todayLabel = JS_DAY_TO_LABEL[new Date().getDay()];
  return frequency.days.includes(todayLabel);
}

function normalizeFrequency(frequency: HabitFrequency): HabitFrequency {
  if (frequency.type === 'daily') {
    return { type: 'daily' };
  }
  if (frequency.type === 'specific_days') {
    const days = Array.from(new Set(frequency.days ?? []));
    return days.length > 0
      ? { type: 'specific_days', days }
      : { type: 'daily' };
  }
  const target = Math.min(7, Math.max(1, Math.round(frequency.targetDaysPerWeek ?? 3)));
  return { type: 'weekly', targetDaysPerWeek: target };
}

function mapRowToHabit(row: HabitRow, completedDates: string[]): Habit {
  const todayStr = getLocalDateString();
  const completedToday = completedDates.includes(todayStr);
  const todayStatus: TodayHabitStatus = completedToday
    ? 'completed'
    : isHabitScheduledToday(row.frequency)
      ? 'pending'
      : 'not_scheduled_today';

  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    category: row.category,
    frequency: row.frequency,
    startDate: row.start_date,
    streak: row.current_streak,
    bestStreak: row.best_streak,
    completedToday,
    todayStatus,
    timeOfDay: row.time_of_day ?? undefined,
    completedDates,
    createdAt: row.created_at,
  };
}

export async function fetchHabits(): Promise<Habit[] | null> {
  try {
    const [habitsRes, logsRes] = await Promise.all([
      supabase.from('habits').select('*').order('created_at', { ascending: false }),
      supabase.from('habit_logs').select('habit_id, completed_date'),
    ]);

    if (habitsRes.error) {
      logDevWarn('[habitsService] fetchHabits error:', habitsRes.error.message);
      return null;
    }

    const logsByHabit = new Map<string, string[]>();
    if (!logsRes.error && logsRes.data) {
      for (const log of logsRes.data as HabitLogRow[]) {
        const list = logsByHabit.get(log.habit_id) ?? [];
        list.push(log.completed_date);
        logsByHabit.set(log.habit_id, list);
      }
    }

    return (habitsRes.data as HabitRow[]).map((row) =>
      mapRowToHabit(row, logsByHabit.get(row.id) ?? [])
    );
  } catch (err) {
    logDevWarn('[habitsService] fetchHabits exception:', err);
    return null;
  }
}

export async function createHabit(habit: Habit, userId: string): Promise<Habit | null> {
  try {
    const normalizedFrequency = normalizeFrequency(habit.frequency);
    const { data, error } = await supabase
      .from('habits')
      .insert({
        user_id: userId,
        name: clampText(habit.name, INPUT_LIMITS.habitName) || 'Untitled Habit',
        description: habit.description?.trim()
          ? clampText(habit.description, INPUT_LIMITS.habitDescription)
          : null,
        category: clampText(habit.category || 'Mindfulness', INPUT_LIMITS.category) || 'Mindfulness',
        frequency: normalizedFrequency,
        start_date: habit.startDate || getLocalDateString(),
        current_streak: Math.max(0, habit.streak ?? 0),
        best_streak: Math.max(0, habit.bestStreak ?? 0),
        time_of_day: habit.timeOfDay ?? null,
      })
      .select('*')
      .single();

    if (error) {
      logDevWarn('[habitsService] createHabit error:', error.message);
      return null;
    }

    const created = mapRowToHabit(data as HabitRow, habit.completedToday ? [getLocalDateString()] : []);
    if (habit.completedToday) {
      await setHabitCompletion(created, getLocalDateString(), true, userId);
    }
    return created;
  } catch (err) {
    logDevWarn('[habitsService] createHabit exception:', err);
    return null;
  }
}

export async function updateHabit(habit: Habit, userId: string): Promise<void> {
  try {
    const normalizedFrequency = normalizeFrequency(habit.frequency);
    const { error } = await supabase
      .from('habits')
      .update({
        name: clampText(habit.name, INPUT_LIMITS.habitName) || 'Untitled Habit',
        description: habit.description?.trim()
          ? clampText(habit.description, INPUT_LIMITS.habitDescription)
          : null,
        category: clampText(habit.category || 'Mindfulness', INPUT_LIMITS.category) || 'Mindfulness',
        frequency: normalizedFrequency,
        start_date: habit.startDate || getLocalDateString(),
        current_streak: Math.max(0, habit.streak ?? 0),
        best_streak: Math.max(0, habit.bestStreak ?? 0),
        time_of_day: habit.timeOfDay ?? null,
      })
      .eq('id', habit.id)
      .eq('user_id', userId);

    if (error) {
      logDevWarn('[habitsService] updateHabit error:', error.message);
    }
  } catch (err) {
    logDevWarn('[habitsService] updateHabit exception:', err);
  }
}

export async function setHabitCompletion(
  habit: Habit,
  dateStr: string,
  isCompleted: boolean,
  userId: string
): Promise<void> {
  try {
    // Prefer the atomic RPC when deployed; fall back to direct table operations
    const { error: rpcError } = await supabase.rpc('toggle_habit_completion', {
      p_habit_id: habit.id,
      p_completed_date: dateStr,
      p_is_completed: isCompleted,
      p_current_streak: Math.max(0, habit.streak),
      p_best_streak: Math.max(0, habit.bestStreak),
    });

    if (!rpcError) {
      return;
    }

    if (isCompleted) {
      await supabase.from('habit_logs').upsert(
        {
          habit_id: habit.id,
          user_id: userId,
          completed_date: dateStr,
        },
        { onConflict: 'habit_id,completed_date' }
      );
    } else {
      await supabase
        .from('habit_logs')
        .delete()
        .eq('habit_id', habit.id)
        .eq('user_id', userId)
        .eq('completed_date', dateStr);
    }

    await supabase
      .from('habits')
      .update({
        current_streak: Math.max(0, habit.streak),
        best_streak: Math.max(0, habit.bestStreak),
      })
      .eq('id', habit.id)
      .eq('user_id', userId);
  } catch (err) {
    logDevWarn('[habitsService] setHabitCompletion exception:', err);
  }
}

export async function deleteHabit(id: string, userId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('habits')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      logDevWarn('[habitsService] deleteHabit error:', error.message);
    }
  } catch (err) {
    logDevWarn('[habitsService] deleteHabit exception:', err);
  }
}
