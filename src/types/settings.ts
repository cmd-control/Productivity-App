import { NavTab } from './navigation';

export type SettingsCategory =
  | 'profile'
  | 'workspace'
  | 'planning'
  | 'appearance'
  | 'notifications'
  | 'focus'
  | 'data'
  | 'security'
  | 'about';

export type ThemePreference = 'dark' | 'light' | 'system';
export type LayoutDensity = 'comfortable' | 'compact';
export type TaskSortOrder = 'dueDate' | 'priority' | 'createdAt';
export type WeekStartDay = 'Monday' | 'Sunday' | 'Saturday';

export interface AppSettings {
  profile: {
    fullName: string;
    email: string;
    avatarDataUrl: string | null;
  };
  workspace: {
    defaultView: Exclude<NavTab, 'settings'>;
    showCompletedTasks: boolean;
    showDueDateBadges: boolean;
    defaultTaskSort: TaskSortOrder;
    confirmBeforeDelete: boolean;
  };
  planning: {
    firstDayOfWeek: WeekStartDay;
    workStartTime: string;
    workEndTime: string;
    showWeekNumbers: boolean;
    defaultTaskDurationMinutes: number;
  };
  appearance: {
    theme: ThemePreference;
    accentColor: string;
    density: LayoutDensity;
  };
  notifications: {
    taskReminders: boolean;
    deadlineAlerts: boolean;
    dailySummary: boolean;
    activityAlerts: boolean;
  };
  focus: {
    sessionDurationMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    autoStartBreak: boolean;
  };
  data: {
    autoLocalBackup: boolean;
    lastExportedAt: string | null;
  };
  security: {
    analyticsEnabled: boolean;
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  profile: {
    fullName: 'Ayush',
    email: '',
    avatarDataUrl: null,
  },
  workspace: {
    defaultView: 'habits',
    showCompletedTasks: true,
    showDueDateBadges: true,
    defaultTaskSort: 'dueDate',
    confirmBeforeDelete: true,
  },
  planning: {
    firstDayOfWeek: 'Monday',
    workStartTime: '09:00',
    workEndTime: '18:00',
    showWeekNumbers: false,
    defaultTaskDurationMinutes: 30,
  },
  appearance: {
    theme: 'dark',
    accentColor: '#F86939',
    density: 'comfortable',
  },
  notifications: {
    taskReminders: true,
    deadlineAlerts: true,
    dailySummary: false,
    activityAlerts: true,
  },
  focus: {
    sessionDurationMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    autoStartBreak: false,
  },
  data: {
    autoLocalBackup: true,
    lastExportedAt: null,
  },
  security: {
    analyticsEnabled: true,
  },
};
