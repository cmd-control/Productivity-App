import { AppSettings, DEFAULT_SETTINGS } from '../types/settings';
import { clampText, INPUT_LIMITS, isSafeAvatarDataUrl } from '../utils/validation';

const SETTINGS_STORAGE_KEY = 'kaizen_settings_v1';

const VALID_VIEWS = new Set(['habits', 'tasks', 'notes', 'analytics']);
const VALID_SORTS = new Set(['dueDate', 'priority', 'createdAt']);
const VALID_WEEK_DAYS = new Set(['Monday', 'Sunday', 'Saturday']);
const VALID_THEMES = new Set(['dark', 'light', 'system']);
const VALID_DENSITIES = new Set(['comfortable', 'compact']);

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;

    const p = parsed.profile ?? ({} as Partial<AppSettings['profile']>);
    const w = parsed.workspace ?? ({} as Partial<AppSettings['workspace']>);
    const pl = parsed.planning ?? ({} as Partial<AppSettings['planning']>);
    const a = parsed.appearance ?? ({} as Partial<AppSettings['appearance']>);
    const n = parsed.notifications ?? ({} as Partial<AppSettings['notifications']>);
    const f = parsed.focus ?? ({} as Partial<AppSettings['focus']>);
    const d = parsed.data ?? ({} as Partial<AppSettings['data']>);
    const s = parsed.security ?? ({} as Partial<AppSettings['security']>);

    return {
      profile: {
        fullName:
          typeof p.fullName === 'string' && p.fullName.trim()
            ? clampText(p.fullName, INPUT_LIMITS.profileName)
            : DEFAULT_SETTINGS.profile.fullName,
        email:
          typeof p.email === 'string'
            ? clampText(p.email, INPUT_LIMITS.profileEmail)
            : DEFAULT_SETTINGS.profile.email,
        avatarDataUrl: isSafeAvatarDataUrl(p.avatarDataUrl)
          ? (p.avatarDataUrl as string)
          : null,
      },
      workspace: {
        defaultView:
          typeof w.defaultView === 'string' && VALID_VIEWS.has(w.defaultView)
            ? (w.defaultView as AppSettings['workspace']['defaultView'])
            : DEFAULT_SETTINGS.workspace.defaultView,
        showCompletedTasks:
          typeof w.showCompletedTasks === 'boolean'
            ? w.showCompletedTasks
            : DEFAULT_SETTINGS.workspace.showCompletedTasks,
        showDueDateBadges:
          typeof w.showDueDateBadges === 'boolean'
            ? w.showDueDateBadges
            : DEFAULT_SETTINGS.workspace.showDueDateBadges,
        defaultTaskSort:
          typeof w.defaultTaskSort === 'string' && VALID_SORTS.has(w.defaultTaskSort)
            ? (w.defaultTaskSort as AppSettings['workspace']['defaultTaskSort'])
            : DEFAULT_SETTINGS.workspace.defaultTaskSort,
        confirmBeforeDelete:
          typeof w.confirmBeforeDelete === 'boolean'
            ? w.confirmBeforeDelete
            : DEFAULT_SETTINGS.workspace.confirmBeforeDelete,
      },
      planning: {
        firstDayOfWeek:
          typeof pl.firstDayOfWeek === 'string' && VALID_WEEK_DAYS.has(pl.firstDayOfWeek)
            ? (pl.firstDayOfWeek as AppSettings['planning']['firstDayOfWeek'])
            : DEFAULT_SETTINGS.planning.firstDayOfWeek,
        workStartTime:
          typeof pl.workStartTime === 'string' && /^\d{2}:\d{2}$/.test(pl.workStartTime)
            ? pl.workStartTime
            : DEFAULT_SETTINGS.planning.workStartTime,
        workEndTime:
          typeof pl.workEndTime === 'string' && /^\d{2}:\d{2}$/.test(pl.workEndTime)
            ? pl.workEndTime
            : DEFAULT_SETTINGS.planning.workEndTime,
        showWeekNumbers:
          typeof pl.showWeekNumbers === 'boolean'
            ? pl.showWeekNumbers
            : DEFAULT_SETTINGS.planning.showWeekNumbers,
        defaultTaskDurationMinutes:
          typeof pl.defaultTaskDurationMinutes === 'number' &&
          pl.defaultTaskDurationMinutes >= 5 &&
          pl.defaultTaskDurationMinutes <= 480
            ? pl.defaultTaskDurationMinutes
            : DEFAULT_SETTINGS.planning.defaultTaskDurationMinutes,
      },
      appearance: {
        theme:
          typeof a.theme === 'string' && VALID_THEMES.has(a.theme)
            ? (a.theme as AppSettings['appearance']['theme'])
            : DEFAULT_SETTINGS.appearance.theme,
        accentColor: DEFAULT_SETTINGS.appearance.accentColor,
        density:
          typeof a.density === 'string' && VALID_DENSITIES.has(a.density)
            ? (a.density as AppSettings['appearance']['density'])
            : DEFAULT_SETTINGS.appearance.density,
      },
      notifications: {
        taskReminders:
          typeof n.taskReminders === 'boolean'
            ? n.taskReminders
            : DEFAULT_SETTINGS.notifications.taskReminders,
        deadlineAlerts:
          typeof n.deadlineAlerts === 'boolean'
            ? n.deadlineAlerts
            : DEFAULT_SETTINGS.notifications.deadlineAlerts,
        dailySummary:
          typeof n.dailySummary === 'boolean'
            ? n.dailySummary
            : DEFAULT_SETTINGS.notifications.dailySummary,
        activityAlerts:
          typeof n.activityAlerts === 'boolean'
            ? n.activityAlerts
            : DEFAULT_SETTINGS.notifications.activityAlerts,
      },
      focus: {
        sessionDurationMinutes:
          typeof f.sessionDurationMinutes === 'number' &&
          f.sessionDurationMinutes >= 5 &&
          f.sessionDurationMinutes <= 180
            ? f.sessionDurationMinutes
            : DEFAULT_SETTINGS.focus.sessionDurationMinutes,
        shortBreakMinutes:
          typeof f.shortBreakMinutes === 'number' &&
          f.shortBreakMinutes >= 1 &&
          f.shortBreakMinutes <= 60
            ? f.shortBreakMinutes
            : DEFAULT_SETTINGS.focus.shortBreakMinutes,
        longBreakMinutes:
          typeof f.longBreakMinutes === 'number' &&
          f.longBreakMinutes >= 5 &&
          f.longBreakMinutes <= 90
            ? f.longBreakMinutes
            : DEFAULT_SETTINGS.focus.longBreakMinutes,
        autoStartBreak:
          typeof f.autoStartBreak === 'boolean'
            ? f.autoStartBreak
            : DEFAULT_SETTINGS.focus.autoStartBreak,
      },
      data: {
        autoLocalBackup:
          typeof d.autoLocalBackup === 'boolean'
            ? d.autoLocalBackup
            : DEFAULT_SETTINGS.data.autoLocalBackup,
        lastExportedAt:
          typeof d.lastExportedAt === 'string' ? d.lastExportedAt : null,
      },
      security: {
        analyticsEnabled:
          typeof s.analyticsEnabled === 'boolean'
            ? s.analyticsEnabled
            : DEFAULT_SETTINGS.security.analyticsEnabled,
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

export function resetSettings(): AppSettings {
  saveSettings(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export function applyAppearanceSettings(settings: AppSettings): void {
  const root = document.documentElement;
  const { theme, density } = settings.appearance;

  let resolvedTheme: 'dark' | 'light' = 'dark';
  if (theme === 'light') {
    resolvedTheme = 'light';
  } else if (theme === 'system' && typeof window !== 'undefined' && window.matchMedia) {
    resolvedTheme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  root.setAttribute('data-theme', resolvedTheme);
  root.setAttribute('data-density', density);
}
