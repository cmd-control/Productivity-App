import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MobileContainer } from './components/layout/MobileContainer';
import { BottomNav } from './components/layout/BottomNav';
import { AuthScreen } from './components/auth/AuthScreen';
import { TasksScreen } from './components/tasks/TasksScreen';
import { HabitsScreen } from './components/habits/HabitsScreen';
import { NotesScreen } from './components/notes/NotesScreen';
import { AnalyticsScreen } from './components/analytics/AnalyticsScreen';
import { SettingsScreen } from './components/settings/SettingsScreen';
import { Task } from './types/tasks';
import { Habit } from './types/habits';
import { Note } from './types/notes';
import { NavTab } from './types/navigation';
import { AppSettings } from './types/settings';
import {
  applyAppearanceSettings,
  loadSettings,
  resetSettings,
  saveSettings,
} from './services/settingsService';
import {
  ensureSupabaseSession,
  getPinLockoutRemainingSeconds,
  verifyAppPin,
} from './services/authService';
import {
  initCapacitorApp,
  registerAndroidBackHandler,
  registerAndroidResumeHandler,
} from './services/capacitorBridge';
import {
  runDailyReset,
  scheduleMidnightReset,
} from './services/dailyResetService';
import { storageFallback } from './services/storageFallback';
import {
  isUuid,
  loadWorkspaceData,
  syncHabitDiff,
  syncTaskDiff,
} from './services/workspaceSync';
import * as notesService from './services/notesService';

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activeTab, setActiveTab] = useState<NavTab>(() => settings.workspace.defaultView);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isUnlocking, setIsUnlocking] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const [tasks, setTasks] = useState<Task[]>(() => storageFallback.getTasks());
  const [habits, setHabits] = useState<Habit[]>(() => storageFallback.getHabits());
  const [notes, setNotes] = useState<Note[]>(() => storageFallback.getNotes());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddRequested, setIsAddRequested] = useState(false);
  const [closeModalSignal, setCloseModalSignal] = useState(0);

  const tasksRef = useRef<Task[]>(tasks);
  const habitsRef = useRef<Habit[]>(habits);
  const notesRef = useRef<Note[]>(notes);
  const activeTabRef = useRef<NavTab>(activeTab);
  const isModalOpenRef = useRef<boolean>(isModalOpen);
  const tabHistoryRef = useRef<NavTab[]>([]);
  tasksRef.current = tasks;
  habitsRef.current = habits;
  notesRef.current = notes;
  activeTabRef.current = activeTab;
  isModalOpenRef.current = isModalOpen;

  useEffect(() => {
    void initCapacitorApp();
  }, []);

  const handleGoBack = useCallback((): boolean => {
    if (isModalOpenRef.current) {
      setCloseModalSignal((n) => n + 1);
      setIsModalOpen(false);
      return true;
    }
    if (tabHistoryRef.current.length > 0) {
      const prevTab = tabHistoryRef.current.pop()!;
      setIsAddRequested(false);
      setActiveTab(prevTab);
      return true;
    }
    if (activeTabRef.current === 'analytics' || activeTabRef.current === 'settings') {
      setActiveTab(settings.workspace.defaultView);
      return true;
    }
    return false;
  }, [settings.workspace.defaultView]);

  useEffect(() => {
    const handlePopState = () => {
      handleGoBack();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [handleGoBack]);

  useEffect(() => {
    if (!isAuthenticated || !isModalOpen) return;
    window.history.pushState({ kaizenModal: true }, '');
  }, [isAuthenticated, isModalOpen]);

  useEffect(() => {
    return registerAndroidBackHandler(handleGoBack);
  }, [handleGoBack]);

  useEffect(() => {
    const performDailyCheck = () => {
      const result = runDailyReset({
        habits: habitsRef.current,
        tasks: tasksRef.current,
      });

      if (result.habitsChanged) {
        setHabits(result.habits);
        storageFallback.saveHabits(result.habits);
      }
      if (result.tasksChanged) {
        setTasks(result.tasks);
        storageFallback.saveTasks(result.tasks);
      }
    };

    // Run once on mount to reconcile initial localStorage state
    performDailyCheck();

    let cancelMidnightTimer = scheduleMidnightReset(performDailyCheck);

    const handleResumeOrTimeChange = () => {
      performDailyCheck();
      cancelMidnightTimer();
      cancelMidnightTimer = scheduleMidnightReset(performDailyCheck);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        handleResumeOrTimeChange();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleResumeOrTimeChange);
    window.addEventListener('pageshow', handleResumeOrTimeChange);
    window.addEventListener('timezonechange', handleResumeOrTimeChange);
    const unregisterNativeResume = registerAndroidResumeHandler(handleResumeOrTimeChange);

    return () => {
      cancelMidnightTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleResumeOrTimeChange);
      window.removeEventListener('pageshow', handleResumeOrTimeChange);
      window.removeEventListener('timezonechange', handleResumeOrTimeChange);
      unregisterNativeResume();
    };
  }, []);

  useEffect(() => {
    applyAppearanceSettings(settings);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!isAuthenticated) return;

    let isMounted = true;

    const hydrateWorkspace = async () => {
      const uid = await ensureSupabaseSession();
      if (!isMounted) return;
      setUserId(uid);

      const data = await loadWorkspaceData(uid);
      if (!isMounted) return;

      const resetResult = runDailyReset({
        habits: data.habits,
        tasks: data.tasks,
      });

      if (resetResult.tasksChanged) {
        storageFallback.saveTasks(resetResult.tasks);
      }
      if (resetResult.habitsChanged) {
        storageFallback.saveHabits(resetResult.habits);
      }

      setTasks(resetResult.tasks);
      setHabits(resetResult.habits);
      setNotes(data.notes);
    };

    void hydrateWorkspace();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const handleVerifyPin = async (pin: string): Promise<boolean> => {
    const lockoutSeconds = getPinLockoutRemainingSeconds();
    if (lockoutSeconds > 0) {
      setAuthError(`Too many failed attempts. Try again in ${lockoutSeconds}s.`);
      return false;
    }

    const isValid = await verifyAppPin(pin);
    if (isValid) {
      setAuthError(null);
      setIsUnlocking(true);
      window.setTimeout(() => {
        setIsAuthenticated(true);
        setIsUnlocking(false);
      }, 220);
      return true;
    }

    const nextLockout = getPinLockoutRemainingSeconds();
    if (nextLockout > 0) {
      setAuthError(`Too many failed attempts. Try again in ${nextLockout}s.`);
    } else {
      setAuthError('Incorrect PIN. Please try again.');
    }
    return false;
  };

  const handleTasksChange: React.Dispatch<React.SetStateAction<Task[]>> = useCallback(
    (updater) => {
      const prevTasks = tasksRef.current;
      const nextTasks = typeof updater === 'function' ? updater(prevTasks) : updater;

      setTasks(nextTasks);
      storageFallback.saveTasks(nextTasks);

      if (userId) {
        void syncTaskDiff(prevTasks, nextTasks, userId, (tempId, realTask) => {
          setTasks((current) => {
            const reconciled = current.map((t) => (t.id === tempId ? realTask : t));
            storageFallback.saveTasks(reconciled);
            return reconciled;
          });
        });
      }
    },
    [userId]
  );

  const handleHabitsChange: React.Dispatch<React.SetStateAction<Habit[]>> = useCallback(
    (updater) => {
      const prevHabits = habitsRef.current;
      const nextHabits = typeof updater === 'function' ? updater(prevHabits) : updater;

      setHabits(nextHabits);
      storageFallback.saveHabits(nextHabits);

      if (userId) {
        void syncHabitDiff(prevHabits, nextHabits, userId, (tempId, realHabit) => {
          setHabits((current) => {
            const reconciled = current.map((h) => (h.id === tempId ? realHabit : h));
            storageFallback.saveHabits(reconciled);
            return reconciled;
          });
        });
      }
    },
    [userId]
  );

  const navigateToTab = useCallback((tab: NavTab) => {
    if (tab === activeTabRef.current) return;
    tabHistoryRef.current = [...tabHistoryRef.current.slice(-29), activeTabRef.current];
    window.history.pushState({ kaizenNav: true, tab }, '');
    setIsModalOpen(false);
    setIsAddRequested(false);
    setActiveTab(tab);
  }, []);

  const handleOpenAnalytics = () => {
    navigateToTab('analytics');
  };

  const handleOpenSettings = () => {
    navigateToTab('settings');
  };

  const handleUpdateSettings = (updater: (prev: AppSettings) => AppSettings) => {
    setSettings((prev) => updater(prev));
  };

  const handleResetSettings = () => {
    const defaults = resetSettings();
    setSettings(defaults);
  };

  const handleClearCompletedTasks = () => {
    handleTasksChange((prev) => prev.filter((t) => !t.isCompleted));
  };

  const handleLockApp = () => {
    tabHistoryRef.current = [];
    setIsAuthenticated(false);
    setAuthError(null);
  };

  const handleTabChange = (tab: NavTab) => {
    navigateToTab(tab);
  };

  const handleAddClick = () => {
    if (activeTab === 'analytics') {
      setActiveTab('tasks');
    }
    setIsAddRequested(true);
  };

  const handleAddNote = (noteData: { title: string; content: string }) => {
    const tempId = `note-${Date.now()}`;
    const newNote: Note = {
      id: tempId,
      title: noteData.title,
      content: noteData.content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const nextNotes = [newNote, ...notesRef.current];
    setNotes(nextNotes);
    storageFallback.saveNotes(nextNotes);

    if (userId) {
      void notesService.createNote(noteData, userId).then((created) => {
        if (!created) return;
        setNotes((current) => {
          const reconciled = current.map((n) => (n.id === tempId ? created : n));
          storageFallback.saveNotes(reconciled);
          return reconciled;
        });
      });
    }
  };

  const handleUpdateNote = (id: string, noteData: { title: string; content: string }) => {
    const nextNotes = notesRef.current.map((n) =>
      n.id === id
        ? {
            ...n,
            title: noteData.title,
            content: noteData.content,
            updatedAt: new Date().toISOString(),
          }
        : n
    );
    setNotes(nextNotes);
    storageFallback.saveNotes(nextNotes);

    if (userId && isUuid(id)) {
      void notesService.updateNote(id, noteData, userId);
    }
  };

  const handleDeleteNote = (id: string) => {
    const nextNotes = notesRef.current.filter((n) => n.id !== id);
    setNotes(nextNotes);
    storageFallback.saveNotes(nextNotes);

    if (userId && isUuid(id)) {
      void notesService.deleteNote(id, userId);
    }
  };

  const handleTogglePinNote = (id: string) => {
    const target = notesRef.current.find((n) => n.id === id);
    const nextPinned = !target?.isPinned;

    const nextNotes = notesRef.current.map((n) =>
      n.id === id ? { ...n, isPinned: nextPinned } : n
    );
    setNotes(nextNotes);
    storageFallback.saveNotes(nextNotes);

    if (userId && isUuid(id)) {
      void notesService.togglePinNote(id, nextPinned, userId);
    }
  };

  return (
    <MobileContainer>
      {!isAuthenticated ? (
        <AuthScreen
          onSubmitPin={handleVerifyPin}
          errorMessage={authError}
          onClearError={() => setAuthError(null)}
          isUnlocking={isUnlocking}
        />
      ) : (
        <div className="app-unlock-enter">
          <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
            <div key={activeTab} className="tab-shuttle-bounce">
              {activeTab === 'tasks' && (
                <TasksScreen
                  tasks={tasks}
                  onTasksChange={handleTasksChange}
                  onOpenAnalytics={handleOpenAnalytics}
                  onOpenSettings={handleOpenSettings}
                  onModalStateChange={setIsModalOpen}
                  isAddRequested={isAddRequested}
                  onAddHandled={() => setIsAddRequested(false)}
                  closeModalSignal={closeModalSignal}
                />
              )}
              {activeTab === 'habits' && (
                <HabitsScreen
                  habits={habits}
                  onHabitsChange={handleHabitsChange}
                  onOpenAnalytics={handleOpenAnalytics}
                  onOpenSettings={handleOpenSettings}
                  onModalStateChange={setIsModalOpen}
                  isAddRequested={isAddRequested}
                  onAddHandled={() => setIsAddRequested(false)}
                  closeModalSignal={closeModalSignal}
                />
              )}
              {activeTab === 'notes' && (
                <NotesScreen
                  notes={notes}
                  onAddNote={handleAddNote}
                  onUpdateNote={handleUpdateNote}
                  onDeleteNote={handleDeleteNote}
                  onTogglePinNote={handleTogglePinNote}
                  onOpenAnalytics={handleOpenAnalytics}
                  onOpenSettings={handleOpenSettings}
                  onEditorStateChange={setIsModalOpen}
                  isAddRequested={isAddRequested}
                  onAddHandled={() => setIsAddRequested(false)}
                  closeModalSignal={closeModalSignal}
                />
              )}
              {activeTab === 'analytics' && (
                <AnalyticsScreen
                  tasks={tasks}
                  habits={habits}
                  onNavigateTab={() => {
                    if (!handleGoBack()) {
                      navigateToTab(settings.workspace.defaultView);
                    }
                  }}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsScreen
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  onResetSettings={handleResetSettings}
                  onNavigateTab={() => {
                    if (!handleGoBack()) {
                      navigateToTab(settings.workspace.defaultView);
                    }
                  }}
                  onLockApp={handleLockApp}
                  tasks={tasks}
                  habits={habits}
                  notes={notes}
                  onClearCompletedTasks={handleClearCompletedTasks}
                  userId={userId}
                />
              )}
            </div>
          </main>

          {!isModalOpen && (
            <BottomNav
              activeTab={activeTab}
              onTabChange={handleTabChange}
              onAddClick={handleAddClick}
            />
          )}
        </div>
      )}
    </MobileContainer>
  );
}

export default App;
