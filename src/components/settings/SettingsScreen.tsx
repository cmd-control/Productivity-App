import React, { useState, useRef } from 'react';
import {
  ArrowLeft,
  User,
  LayoutGrid,
  Calendar,
  Palette,
  Bell,
  Timer,
  Database,
  Shield,
  HelpCircle,
  Download,
  Trash2,
  RotateCcw,
  Lock,
  Upload,
  Check,
  Copy,
} from 'lucide-react';
import { AppSettings, SettingsCategory, ThemePreference, LayoutDensity, TaskSortOrder, WeekStartDay } from '../../types/settings';
import { NavTab } from '../../types/navigation';
import { Task } from '../../types/tasks';
import { Habit } from '../../types/habits';
import { Note } from '../../types/notes';
import { useScrolled } from '../common/useScrolled';
import {
  clampText,
  INPUT_LIMITS,
  isSafeAvatarDataUrl,
  isValidOptionalEmail,
  validateAvatarFile,
} from '../../utils/validation';
import './SettingsScreen.css';

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onResetSettings: () => void;
  onNavigateTab: (tab: NavTab) => void;
  onLockApp: () => void;
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
  onClearCompletedTasks: () => void;
  userId: string | null;
}

interface NavItem {
  id: SettingsCategory;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const SETTINGS_NAV_ITEMS: NavItem[] = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'workspace', label: 'Workspace', icon: LayoutGrid },
  { id: 'planning', label: 'Planning', icon: Calendar },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'focus', label: 'Focus Preferences', icon: Timer },
  { id: 'data', label: 'Data & Backup', icon: Database },
  { id: 'security', label: 'Privacy & Security', icon: Shield },
  { id: 'about', label: 'Help & About', icon: HelpCircle },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
  onNavigateTab,
  onLockApp,
  tasks,
  habits,
  notes,
  onClearCompletedTasks,
  userId,
}) => {
  const { isScrolled, handleScroll } = useScrolled(8);
  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('profile');

  // Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(settings.profile.fullName);
  const [draftEmail, setDraftEmail] = useState(settings.profile.email);
  const [profileError, setProfileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Notification permission state
  const [notificationPermission, setNotificationPermission] = useState<string>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  // Feedback / Diagnostics copy state
  const [copiedInfo, setCopiedInfo] = useState(false);
  const [clearConfirm, setClearConfirm] = useState(false);

  const completedTasksCount = tasks.filter((t) => t.isCompleted).length;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = clampText(draftName, INPUT_LIMITS.profileName);
    const cleanedEmail = clampText(draftEmail, INPUT_LIMITS.profileEmail);

    if (!cleanedName) {
      setProfileError('Full name is required.');
      return;
    }

    if (!isValidOptionalEmail(cleanedEmail)) {
      setProfileError('Please enter a valid email address.');
      return;
    }

    setProfileError(null);
    onUpdateSettings((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        fullName: cleanedName,
        email: cleanedEmail,
      },
    }));
    setIsEditingProfile(false);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateAvatarFile(file);
    if (!validation.valid) {
      setProfileError(validation.error ?? 'Invalid image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && isSafeAvatarDataUrl(reader.result)) {
        setProfileError(null);
        onUpdateSettings((prev) => ({
          ...prev,
          profile: { ...prev.profile, avatarDataUrl: reader.result as string },
        }));
      } else {
        setProfileError('Unsupported image format.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    const result = await Notification.requestPermission();
    setNotificationPermission(result);
  };

  const handleExportData = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      app: 'Kaizen',
      version: '0.1.0',
      tasks,
      habits,
      notes,
      settings,
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    link.href = url;
    link.download = `kaizen-backup-${dateStr}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onUpdateSettings((prev) => ({
      ...prev,
      data: { ...prev.data, lastExportedAt: new Date().toISOString() },
    }));
  };

  const handleCopyDiagnostics = async () => {
    const diagnostics = [
      'App: Kaizen v0.1.0',
      `Theme: ${settings.appearance.theme} (${settings.appearance.density})`,
      `Storage Mode: ${userId ? 'Supabase + Local Cache' : 'Local Storage'}`,
      `Counts: ${tasks.length} tasks, ${habits.length} habits, ${notes.length} notes`,
      `Platform: ${navigator.userAgent}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(diagnostics);
      setCopiedInfo(true);
      window.setTimeout(() => setCopiedInfo(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <div className="settings-screen-container">
      <div className="settings-scroll-content" onScroll={handleScroll}>
        {/* Page Header */}
        <header className={`settings-page-header ${isScrolled ? 'is-scrolled' : ''}`}>
          <div className="settings-header-row">
            <button
              type="button"
              className="settings-back-btn"
              onClick={() => onNavigateTab('habits')}
              aria-label="Back to workspace"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="settings-header-text">
              <h1 className="settings-title">Settings</h1>
              <p className="settings-description">
                Manage your account, workspace, and application preferences.
              </p>
            </div>
          </div>
        </header>

        {/* Main Settings Layout: Vertical Nav + Dynamic Section Content */}
        <div className="settings-layout">
          <nav className="settings-nav" aria-label="Settings categories">
            {SETTINGS_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeCategory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`settings-nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveCategory(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon size={16} className="settings-nav-icon" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <section className="settings-content" aria-live="polite">
            {/* 1. PROFILE */}
            {activeCategory === 'profile' && (
              <div className="settings-panel">
                <div className="settings-section-header">
                  <h2 className="settings-section-title">Profile</h2>
                  <p className="settings-section-subtitle">
                    Your personal identity stored in this workspace.
                  </p>
                </div>

                <div className="settings-profile-card">
                  <div className="settings-avatar">
                    {settings.profile.avatarDataUrl ? (
                      <img
                        src={settings.profile.avatarDataUrl}
                        alt={settings.profile.fullName}
                        className="settings-avatar-img"
                      />
                    ) : (
                      <span>{getInitials(settings.profile.fullName)}</span>
                    )}
                  </div>
                  <div className="settings-profile-meta">
                    <div className="settings-profile-name">{settings.profile.fullName}</div>
                    <div className="settings-profile-email">
                      {settings.profile.email || 'No email set'}
                    </div>
                  </div>
                  <div className="settings-avatar-actions">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      className="settings-hidden-input"
                    />
                    <button
                      type="button"
                      className="settings-btn-secondary"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={14} />
                      <span>Photo</span>
                    </button>
                    {settings.profile.avatarDataUrl && (
                      <button
                        type="button"
                        className="settings-btn-ghost"
                        onClick={() =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            profile: { ...prev.profile, avatarDataUrl: null },
                          }))
                        }
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {profileError && (
                  <div className="settings-notice" role="alert" style={{ color: 'var(--error)', borderColor: 'var(--error-border)', backgroundColor: 'var(--error-bg)' }}>
                    <span>{profileError}</span>
                  </div>
                )}

                {!isEditingProfile ? (
                  <div className="settings-list">
                    <div className="settings-row">
                      <div className="settings-row-info">
                        <span className="settings-row-label">Full name</span>
                        <span className="settings-row-value">{settings.profile.fullName}</span>
                      </div>
                    </div>
                    <div className="settings-row">
                      <div className="settings-row-info">
                        <span className="settings-row-label">Email address</span>
                        <span className="settings-row-value">
                          {settings.profile.email || 'Not configured'}
                        </span>
                      </div>
                    </div>
                    <div className="settings-actions-bar">
                      <button
                        type="button"
                        className="settings-btn-primary"
                        onClick={() => {
                          setDraftName(settings.profile.fullName);
                          setDraftEmail(settings.profile.email);
                          setIsEditingProfile(true);
                        }}
                      >
                        Edit Profile
                      </button>
                    </div>
                  </div>
                ) : (
                  <form className="settings-form" onSubmit={handleSaveProfile}>
                    <div className="settings-field">
                      <label htmlFor="profile-name" className="settings-field-label">
                        Full name
                      </label>
                      <input
                        id="profile-name"
                        type="text"
                        className="settings-input"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="settings-field">
                      <label htmlFor="profile-email" className="settings-field-label">
                        Email address
                      </label>
                      <input
                        id="profile-email"
                        type="email"
                        className="settings-input"
                        placeholder="you@example.com"
                        value={draftEmail}
                        onChange={(e) => setDraftEmail(e.target.value)}
                      />
                    </div>
                    <div className="settings-actions-bar">
                      <button
                        type="button"
                        className="settings-btn-secondary"
                        onClick={() => setIsEditingProfile(false)}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="settings-btn-primary">
                        Save Changes
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* 2. WORKSPACE */}
            {activeCategory === 'workspace' && (
              <div className="settings-panel">
                <div className="settings-section-header">
                  <h2 className="settings-section-title">Workspace</h2>
                  <p className="settings-section-subtitle">
                    Configure default views and task behavior.
                  </p>
                </div>

                <div className="settings-list">
                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Default dashboard view</span>
                      <span className="settings-row-hint">
                        Screen opened immediately after unlocking
                      </span>
                    </div>
                    <select
                      className="settings-select"
                      value={settings.workspace.defaultView}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          workspace: {
                            ...prev.workspace,
                            defaultView: e.target.value as AppSettings['workspace']['defaultView'],
                          },
                        }))
                      }
                    >
                      <option value="habits">Habits</option>
                      <option value="tasks">Tasks</option>
                      <option value="notes">Notes</option>
                      <option value="analytics">Analytics</option>
                    </select>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Default task sorting</span>
                      <span className="settings-row-hint">
                        Preferred ordering for task lists
                      </span>
                    </div>
                    <select
                      className="settings-select"
                      value={settings.workspace.defaultTaskSort}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          workspace: {
                            ...prev.workspace,
                            defaultTaskSort: e.target.value as TaskSortOrder,
                          },
                        }))
                      }
                    >
                      <option value="dueDate">Due Date</option>
                      <option value="priority">Priority</option>
                      <option value="createdAt">Created Date</option>
                    </select>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Show completed tasks</span>
                      <span className="settings-row-hint">
                        Include completed items in task summaries
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.workspace.showCompletedTasks}
                      label="Show completed tasks"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          workspace: { ...prev.workspace, showCompletedTasks: checked },
                        }))
                      }
                    />
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Show due date badges</span>
                      <span className="settings-row-hint">
                        Display overdue and upcoming status indicators
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.workspace.showDueDateBadges}
                      label="Show due date badges"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          workspace: { ...prev.workspace, showDueDateBadges: checked },
                        }))
                      }
                    />
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Confirm before deleting</span>
                      <span className="settings-row-hint">
                        Prompt for confirmation before removing items
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.workspace.confirmBeforeDelete}
                      label="Confirm before deleting"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          workspace: { ...prev.workspace, confirmBeforeDelete: checked },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. PLANNING */}
            {activeCategory === 'planning' && (
              <div className="settings-panel">
                <div className="settings-section-header">
                  <h2 className="settings-section-title">Planning</h2>
                  <p className="settings-section-subtitle">
                    Set your weekly schedule and calendar defaults.
                  </p>
                </div>

                <div className="settings-list">
                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">First day of the week</span>
                      <span className="settings-row-hint">
                        Used for weekly presets and habit cadences
                      </span>
                    </div>
                    <select
                      className="settings-select"
                      value={settings.planning.firstDayOfWeek}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          planning: {
                            ...prev.planning,
                            firstDayOfWeek: e.target.value as WeekStartDay,
                          },
                        }))
                      }
                    >
                      <option value="Monday">Monday</option>
                      <option value="Sunday">Sunday</option>
                      <option value="Saturday">Saturday</option>
                    </select>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Working hours</span>
                      <span className="settings-row-hint">
                        Daily active window for planning
                      </span>
                    </div>
                    <div className="settings-time-range">
                      <input
                        type="time"
                        className="settings-input settings-input--compact"
                        value={settings.planning.workStartTime}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            planning: { ...prev.planning, workStartTime: e.target.value },
                          }))
                        }
                        aria-label="Work start time"
                      />
                      <span className="settings-range-sep">to</span>
                      <input
                        type="time"
                        className="settings-input settings-input--compact"
                        value={settings.planning.workEndTime}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            planning: { ...prev.planning, workEndTime: e.target.value },
                          }))
                        }
                        aria-label="Work end time"
                      />
                    </div>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Show week numbers</span>
                      <span className="settings-row-hint">
                        Display ISO week numbers in calendar views
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.planning.showWeekNumbers}
                      label="Show week numbers"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          planning: { ...prev.planning, showWeekNumbers: checked },
                        }))
                      }
                    />
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Default task duration</span>
                      <span className="settings-row-hint">
                        Estimated block length for new scheduled tasks
                      </span>
                    </div>
                    <select
                      className="settings-select"
                      value={settings.planning.defaultTaskDurationMinutes}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          planning: {
                            ...prev.planning,
                            defaultTaskDurationMinutes: Number(e.target.value),
                          },
                        }))
                      }
                    >
                      <option value={15}>15 min</option>
                      <option value={30}>30 min</option>
                      <option value={45}>45 min</option>
                      <option value={60}>60 min</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* 4. APPEARANCE */}
            {activeCategory === 'appearance' && (
              <div className="settings-panel">
                <div className="settings-section-header">
                  <h2 className="settings-section-title">Appearance</h2>
                  <p className="settings-section-subtitle">
                    Customize theme mode and interface density.
                  </p>
                </div>

                <div className="settings-list">
                  <div className="settings-row settings-row--stacked">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Theme</span>
                      <span className="settings-row-hint">
                        Midnight Ember dark is the primary application theme
                      </span>
                    </div>
                    <div className="settings-segmented">
                      {(['dark', 'light', 'system'] as ThemePreference[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          className={`settings-segment-btn ${
                            settings.appearance.theme === mode ? 'active' : ''
                          }`}
                          onClick={() =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              appearance: { ...prev.appearance, theme: mode },
                            }))
                          }
                        >
                          {mode.charAt(0).toUpperCase() + mode.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Accent color</span>
                      <span className="settings-row-hint">
                        Fixed to Midnight Ember (#F86939)
                      </span>
                    </div>
                    <div className="settings-accent-badge">
                      <span className="settings-accent-swatch" />
                      <span>Ember</span>
                    </div>
                  </div>

                  <div className="settings-row settings-row--stacked">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Layout density</span>
                      <span className="settings-row-hint">
                        Adjust spacing across lists and containers
                      </span>
                    </div>
                    <div className="settings-segmented">
                      {(['comfortable', 'compact'] as LayoutDensity[]).map((density) => (
                        <button
                          key={density}
                          type="button"
                          className={`settings-segment-btn ${
                            settings.appearance.density === density ? 'active' : ''
                          }`}
                          onClick={() =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              appearance: { ...prev.appearance, density },
                            }))
                          }
                        >
                          {density.charAt(0).toUpperCase() + density.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 5. NOTIFICATIONS */}
            {activeCategory === 'notifications' && (
              <div className="settings-panel">
                <div className="settings-section-header">
                  <h2 className="settings-section-title">Notifications</h2>
                  <p className="settings-section-subtitle">
                    Control reminders, alerts, and summary preferences.
                  </p>
                </div>

                <div className="settings-notice">
                  <span>
                    Browser notification permission:{' '}
                    <strong>{notificationPermission}</strong>.
                  </span>
                  {notificationPermission === 'default' && (
                    <button
                      type="button"
                      className="settings-btn-link"
                      onClick={handleRequestBrowserNotifications}
                    >
                      Enable in browser
                    </button>
                  )}
                </div>

                <div className="settings-list">
                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Task reminders</span>
                      <span className="settings-row-hint">
                        Remind me about scheduled tasks
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.notifications.taskReminders}
                      label="Task reminders"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          notifications: { ...prev.notifications, taskReminders: checked },
                        }))
                      }
                    />
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Upcoming deadline alerts</span>
                      <span className="settings-row-hint">
                        Alert when tasks are due today or tomorrow
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.notifications.deadlineAlerts}
                      label="Upcoming deadline alerts"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          notifications: { ...prev.notifications, deadlineAlerts: checked },
                        }))
                      }
                    />
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Daily productivity summaries</span>
                      <span className="settings-row-hint">
                        End-of-day recap of completed tasks and habits
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.notifications.dailySummary}
                      label="Daily productivity summaries"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          notifications: { ...prev.notifications, dailySummary: checked },
                        }))
                      }
                    />
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Important activity notifications</span>
                      <span className="settings-row-hint">
                        Streak milestones and workspace sync notices
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.notifications.activityAlerts}
                      label="Important activity notifications"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          notifications: { ...prev.notifications, activityAlerts: checked },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 6. FOCUS PREFERENCES */}
            {activeCategory === 'focus' && (
              <div className="settings-panel">
                <div className="settings-section-header">
                  <h2 className="settings-section-title">Focus Preferences</h2>
                  <p className="settings-section-subtitle">
                    Configure focus session and break intervals.
                  </p>
                </div>

                <div className="settings-list">
                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Default focus session duration</span>
                      <span className="settings-row-hint">
                        Length of a standard deep-work block
                      </span>
                    </div>
                    <select
                      className="settings-select"
                      value={settings.focus.sessionDurationMinutes}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          focus: {
                            ...prev.focus,
                            sessionDurationMinutes: Number(e.target.value),
                          },
                        }))
                      }
                    >
                      <option value={15}>15 min</option>
                      <option value={25}>25 min</option>
                      <option value={45}>45 min</option>
                      <option value={60}>60 min</option>
                      <option value={90}>90 min</option>
                    </select>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Short break duration</span>
                      <span className="settings-row-hint">
                        Rest interval between focus blocks
                      </span>
                    </div>
                    <select
                      className="settings-select"
                      value={settings.focus.shortBreakMinutes}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          focus: {
                            ...prev.focus,
                            shortBreakMinutes: Number(e.target.value),
                          },
                        }))
                      }
                    >
                      <option value={5}>5 min</option>
                      <option value={10}>10 min</option>
                      <option value={15}>15 min</option>
                    </select>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Long break duration</span>
                      <span className="settings-row-hint">
                        Extended rest after multiple sessions
                      </span>
                    </div>
                    <select
                      className="settings-select"
                      value={settings.focus.longBreakMinutes}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          focus: {
                            ...prev.focus,
                            longBreakMinutes: Number(e.target.value),
                          },
                        }))
                      }
                    >
                      <option value={15}>15 min</option>
                      <option value={20}>20 min</option>
                      <option value={30}>30 min</option>
                    </select>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Auto-start break</span>
                      <span className="settings-row-hint">
                        Begin break timer automatically when a focus session ends
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.focus.autoStartBreak}
                      label="Auto-start break"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          focus: { ...prev.focus, autoStartBreak: checked },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 7. DATA & BACKUP */}
            {activeCategory === 'data' && (
              <div className="settings-panel">
                <div className="settings-section-header">
                  <h2 className="settings-section-title">Data & Backup</h2>
                  <p className="settings-section-subtitle">
                    Export your workspace data and manage local storage.
                  </p>
                </div>

                <div className="settings-list">
                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Export personal data</span>
                      <span className="settings-row-hint">
                        Download tasks ({tasks.length}), habits ({habits.length}), notes ({notes.length}), and settings as JSON
                      </span>
                    </div>
                    <button
                      type="button"
                      className="settings-btn-secondary"
                      onClick={handleExportData}
                    >
                      <Download size={14} />
                      <span>Export JSON</span>
                    </button>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Automatic local backup</span>
                      <span className="settings-row-hint">
                        Keep an offline copy in browser storage
                        {settings.data.lastExportedAt
                          ? ` · Last export: ${new Date(settings.data.lastExportedAt).toLocaleDateString()}`
                          : ''}
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.data.autoLocalBackup}
                      label="Automatic local backup"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          data: { ...prev.data, autoLocalBackup: checked },
                        }))
                      }
                    />
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Clear completed tasks</span>
                      <span className="settings-row-hint">
                        Remove {completedTasksCount} completed {completedTasksCount === 1 ? 'task' : 'tasks'} from your list
                      </span>
                    </div>
                    {!clearConfirm ? (
                      <button
                        type="button"
                        className="settings-btn-danger"
                        disabled={completedTasksCount === 0}
                        onClick={() => setClearConfirm(true)}
                      >
                        <Trash2 size={14} />
                        <span>Clear</span>
                      </button>
                    ) : (
                      <div className="settings-inline-actions">
                        <button
                          type="button"
                          className="settings-btn-ghost"
                          onClick={() => setClearConfirm(false)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="settings-btn-danger"
                          onClick={() => {
                            onClearCompletedTasks();
                            setClearConfirm(false);
                          }}
                        >
                          Confirm
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Reset settings</span>
                      <span className="settings-row-hint">
                        Restore all preferences to their defaults
                      </span>
                    </div>
                    <button
                      type="button"
                      className="settings-btn-secondary"
                      onClick={onResetSettings}
                    >
                      <RotateCcw size={14} />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 8. PRIVACY & SECURITY */}
            {activeCategory === 'security' && (
              <div className="settings-panel">
                <div className="settings-section-header">
                  <h2 className="settings-section-title">Privacy & Security</h2>
                  <p className="settings-section-subtitle">
                    Access lock, session details, and privacy controls.
                  </p>
                </div>

                <div className="settings-list">
                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Passcode lock</span>
                      <span className="settings-row-hint">
                        This application uses a fixed 4-digit PIN lock. Password-based accounts are not enabled in this backend configuration.
                      </span>
                    </div>
                    <button
                      type="button"
                      className="settings-btn-secondary"
                      onClick={onLockApp}
                    >
                      <Lock size={14} />
                      <span>Lock Now</span>
                    </button>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Active session</span>
                      <span className="settings-row-hint">
                        {userId
                          ? `Authenticated anonymous Supabase session (${userId.slice(0, 8)}...)`
                          : 'Local browser session (Supabase offline or anonymous auth disabled)'}
                      </span>
                    </div>
                    <span className="settings-status-pill">Current</span>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Local activity analytics</span>
                      <span className="settings-row-hint">
                        Compute completion trends and insights on-device
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={settings.security.analyticsEnabled}
                      label="Local activity analytics"
                      onChange={(checked) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          security: { ...prev.security, analyticsEnabled: checked },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 9. HELP & ABOUT */}
            {activeCategory === 'about' && (
              <div className="settings-panel">
                <div className="settings-section-header">
                  <h2 className="settings-section-title">Help & About</h2>
                  <p className="settings-section-subtitle">
                    Support resources, diagnostics, and version details.
                  </p>
                </div>

                <div className="settings-list">
                  <div className="settings-row settings-row--stacked">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Help center</span>
                      <span className="settings-row-hint">
                        Kaizen stores your tasks, habits, and notes locally and syncs to Supabase when connected. Every page reload requires the 4-digit PIN to unlock.
                      </span>
                    </div>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Send feedback & report a problem</span>
                      <span className="settings-row-hint">
                        No remote support endpoint is configured. Copy diagnostic details to include in an issue report.
                      </span>
                    </div>
                    <button
                      type="button"
                      className="settings-btn-secondary"
                      onClick={handleCopyDiagnostics}
                    >
                      {copiedInfo ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedInfo ? 'Copied' : 'Copy Info'}</span>
                    </button>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-label">Application version</span>
                      <span className="settings-row-hint">Kaizen Productivity Workspace</span>
                    </div>
                    <span className="settings-version-tag">v0.1.0</span>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

interface ToggleSwitchProps {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, label, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    className={`settings-toggle ${checked ? 'active' : ''}`}
    onClick={() => onChange(!checked)}
  >
    <span className="settings-toggle-thumb" />
  </button>
);

export default SettingsScreen;
