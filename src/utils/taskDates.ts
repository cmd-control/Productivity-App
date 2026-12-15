import { Task } from '../types/tasks';

export type TaskDueDateStatus = NonNullable<Task['dueDateStatus']>;

/**
 * Returns a local calendar date in YYYY-MM-DD format.
 * Defaults to the current date if no date is provided.
 * Does not use toISOString() to ensure local timezone dates are preserved.
 */
export function getLocalDateString(date?: Date): string {
  const d = date ?? new Date();

  if (!(d instanceof Date) || isNaN(d.getTime())) {
    throw new Error('Invalid Date object provided to getLocalDateString.');
  }

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string as a local calendar date (noon local time).
 * Rejects invalid syntax, non-strings, and invalid calendar days (e.g. Feb 30) without silent rollover.
 */
export function parseLocalDate(dateString: string): Date {
  if (typeof dateString !== 'string') {
    throw new Error(`Expected dateString to be a string, received: ${typeof dateString}`);
  }

  const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    throw new Error(`Invalid date format: "${dateString}". Expected YYYY-MM-DD.`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) {
    throw new Error(`Invalid month in date: "${dateString}". Month must be between 01 and 12.`);
  }

  if (day < 1 || day > 31) {
    throw new Error(`Invalid day in date: "${dateString}". Day must be between 01 and 31.`);
  }

  // Use 12:00:00 (noon) local time to eliminate daylight saving time midnight shift anomalies
  const parsed = new Date(year, month - 1, day, 12, 0, 0, 0);

  // Validate that JavaScript did not silently roll over an invalid date (e.g. Feb 30 -> Mar 2)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    throw new Error(`Invalid calendar date: "${dateString}". Date does not exist on the calendar.`);
  }

  return parsed;
}

/**
 * Adds or subtracts calendar days and returns the resulting date in YYYY-MM-DD format.
 * Handles month and year boundaries correctly.
 */
export function addDays(dateString: string, numberOfDays: number): string {
  if (!Number.isInteger(numberOfDays)) {
    throw new Error(`numberOfDays must be an integer, received: ${numberOfDays}`);
  }

  const d = parseLocalDate(dateString);
  d.setDate(d.getDate() + numberOfDays);

  return getLocalDateString(d);
}

/**
 * Returns the Monday of the week containing the supplied date in YYYY-MM-DD format.
 * Week starts on Monday.
 */
export function getWeekStart(dateString: string): string {
  const d = parseLocalDate(dateString);
  const dayOfWeek = d.getDay(); // 0 is Sunday, 1 is Monday, ..., 6 is Saturday
  const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  return addDays(dateString, -diffToMonday);
}

/**
 * Returns the Sunday of the week containing the supplied date in YYYY-MM-DD format.
 * Week ends on Sunday.
 */
export function getWeekEnd(dateString: string): string {
  const monday = getWeekStart(dateString);
  return addDays(monday, 6);
}

/**
 * Formats a local YYYY-MM-DD date into a readable short format (e.g. "Sep 12" or "Sep 12, 2027").
 */
export function formatReadableDate(dateString: string, referenceYear = new Date().getFullYear()): string {
  const d = parseLocalDate(dateString);
  const monthName = d.toLocaleDateString('en-US', { month: 'short' });
  const dayNum = d.getDate();

  if (d.getFullYear() !== referenceYear) {
    return `${monthName} ${dayNum}, ${d.getFullYear()}`;
  }

  return `${monthName} ${dayNum}`;
}

/**
 * Formats task dates for the existing task UI:
 * - If both dates are the same: returns a single readable date (e.g. "Sep 12").
 * - If both dates differ: returns a readable range with arrow (e.g. "Sep 10 → Sep 12").
 * - If there is no due date: returns a start-date label (e.g. "Starts Sep 10") without inventing a deadline.
 */
export function formatDateRange(startDate: string, dueDate: string | null): string {
  // Validate startDate
  parseLocalDate(startDate);

  if (dueDate === null || dueDate === undefined || dueDate.trim() === '') {
    return `Starts ${formatReadableDate(startDate)}`;
  }

  // Validate dueDate
  parseLocalDate(dueDate);

  if (startDate === dueDate) {
    return formatReadableDate(startDate);
  }

  return `${formatReadableDate(startDate)} → ${formatReadableDate(dueDate)}`;
}

/**
 * Derives the task due date status dynamically using calendar-day comparisons:
 * - Returns undefined if dueDate is null or undefined.
 * - Past date: { type: 'overdue', label: 'Overdue', sublabel: 'Overdue by N days' }
 * - Today: { type: 'due-today', label: 'Due today', sublabel: 'Action required' }
 * - Tomorrow: { type: 'due-tomorrow', label: 'Due tomorrow', sublabel: 'Priority Focus' }
 * - Later: { type: 'upcoming', label: 'Due in N days', sublabel: 'Sep 15' }
 *
 * Uses calendar-day differences to ensure daylight saving time transitions cannot alter the calculation.
 * If today is omitted, it defaults to getLocalDateString().
 */
export function getDueDateStatus(
  dueDate: string | null,
  today?: string
): TaskDueDateStatus | undefined {
  if (dueDate === null || dueDate === undefined || dueDate.trim() === '') {
    return undefined;
  }

  const todayStr = today ?? getLocalDateString();

  const dueParsed = parseLocalDate(dueDate);
  const todayParsed = parseLocalDate(todayStr);

  // Calendar day difference using noon timestamps prevents DST shifts from affecting day counts
  const diffDays = Math.round(
    (dueParsed.getTime() - todayParsed.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    const daysPast = Math.abs(diffDays);
    return {
      type: 'overdue',
      label: 'Overdue',
      sublabel: daysPast === 1 ? 'Overdue by 1 day' : `Overdue by ${daysPast} days`
    };
  }

  if (diffDays === 0) {
    return {
      type: 'due-today',
      label: 'Due today',
      sublabel: 'Action required'
    };
  }

  if (diffDays === 1) {
    return {
      type: 'due-tomorrow',
      label: 'Due tomorrow',
      sublabel: 'Priority Focus'
    };
  }

  return {
    type: 'upcoming',
    label: `Due in ${diffDays} days`,
    sublabel: formatReadableDate(dueDate)
  };
}

/**
 * Structure representing dynamic date presets for tasks.
 */
export interface DynamicDatePreset {
  label: 'Today' | 'Tomorrow' | 'This Week' | 'Next Week';
  startDate: string;
  dueDate: string;
  dateRange: string;
}

/**
 * Computes dynamic date presets based on the local calendar date:
 * - Today: start today, due today
 * - Tomorrow: start today, due tomorrow
 * - This Week: start today, due Sunday of current week
 * - Next Week: start next Monday, due next Sunday
 */
export function getDynamicDatePresets(today?: string): DynamicDatePreset[] {
  const todayStr = today ?? getLocalDateString();
  const tomorrowStr = addDays(todayStr, 1);
  const thisWeekEndStr = getWeekEnd(todayStr);
  const nextMondayStr = addDays(getWeekStart(todayStr), 7);
  const nextSundayStr = addDays(thisWeekEndStr, 7);

  return [
    {
      label: 'Today',
      startDate: todayStr,
      dueDate: todayStr,
      dateRange: formatDateRange(todayStr, todayStr)
    },
    {
      label: 'Tomorrow',
      startDate: todayStr,
      dueDate: tomorrowStr,
      dateRange: formatDateRange(todayStr, tomorrowStr)
    },
    {
      label: 'This Week',
      startDate: todayStr,
      dueDate: thisWeekEndStr,
      dateRange: formatDateRange(todayStr, thisWeekEndStr)
    },
    {
      label: 'Next Week',
      startDate: nextMondayStr,
      dueDate: nextSundayStr,
      dateRange: formatDateRange(nextMondayStr, nextSundayStr)
    }
  ];
}

/**
 * Returns true if the task is active and overdue relative to today.
 */
export function isTaskOverdue(dueDate: string | null, isCompleted: boolean, today?: string): boolean {
  if (isCompleted || !dueDate) return false;
  const todayStr = today ?? getLocalDateString();
  return dueDate < todayStr;
}

/**
 * Returns true if the task is active and due today.
 */
export function isTaskDueToday(dueDate: string | null, isCompleted: boolean, today?: string): boolean {
  if (isCompleted || !dueDate) return false;
  const todayStr = today ?? getLocalDateString();
  return dueDate === todayStr;
}

/**
 * Returns true if the task is active and due tomorrow.
 */
export function isTaskDueTomorrow(dueDate: string | null, isCompleted: boolean, today?: string): boolean {
  if (isCompleted || !dueDate) return false;
  const todayStr = today ?? getLocalDateString();
  return dueDate === addDays(todayStr, 1);
}

/**
 * Returns true if the task is active and due in the future (after today).
 */
export function isTaskUpcoming(dueDate: string | null, isCompleted: boolean, today?: string): boolean {
  if (isCompleted || !dueDate) return false;
  const todayStr = today ?? getLocalDateString();
  return dueDate > todayStr;
}

/**
 * Derives dateRange and dueDateStatus from actual startDate and dueDate.
 */
export function deriveTaskDisplayDates(
  startDate: string,
  dueDate: string | null,
  today?: string
): { dateRange: string; dueDateStatus?: TaskDueDateStatus } {
  return {
    dateRange: formatDateRange(startDate, dueDate),
    dueDateStatus: getDueDateStatus(dueDate, today)
  };
}

/**
 * Backward compatibility helper: ensures task dates are valid and derives legacy display properties.
 */
export function normalizeTaskDates(
  task: Partial<Task>,
  today?: string
): {
  startDate: string;
  dueDate: string | null;
  dateRange: string;
  dueDateStatus?: TaskDueDateStatus;
} {
  const todayStr = today ?? getLocalDateString();
  let validStart = todayStr;
  if (task.startDate) {
    try {
      parseLocalDate(task.startDate);
      validStart = task.startDate;
    } catch {
      validStart = todayStr;
    }
  }

  let validDue: string | null = null;
  if (task.dueDate !== undefined && task.dueDate !== null) {
    try {
      parseLocalDate(task.dueDate);
      validDue = task.dueDate;
    } catch {
      validDue = null;
    }
  }

  return {
    startDate: validStart,
    dueDate: validDue,
    ...deriveTaskDisplayDates(validStart, validDue, todayStr)
  };
}
