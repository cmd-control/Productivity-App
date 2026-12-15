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
} from './services/capacitorBridge';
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

  const tasksRef = useRef<Task[]>(tasks);
  const habitsRef = useRef<Habit[]>(habits);
  const notesRef = useRef<Note[]>(notes);
  tasksRef.current = tasks;
  habitsRef.current = habits;
  notesRef.current = notes;

  useEffect(() => {
    void initCapacitorApp();
  }, []);

  useEffect(() => {
    return registerAndroidBackHandler(() => {
      if (isModalOpen) {
        setIsModalOpen(false);
        return true;
      }
      if (isAuthenticated && (activeTab === 'analytics' || activeTab === 'settings')) {
        setActiveTab(settings.workspace.defaultView);
        return true;
      }
      return false;
    });
  }, [isAuthenticated, activeTab, isModalOpen, settings.workspace.defaultView]);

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

      setTasks(data.tasks);
      setHabits(data.habits);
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

  const handleOpenAnalytics = () => {
    setActiveTab('analytics');
  };

  const handleOpenSettings = () => {
    setIsModalOpen(false);
    setIsAddRequested(false);
    setActiveTab('settings');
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
    setIsAuthenticated(false);
    setAuthError(null);
  };

  const handleTabChange = (tab: NavTab) => {
    setIsModalOpen(false);
    setIsAddRequested(false);
    setActiveTab(tab);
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
                />
              )}
              {activeTab === 'analytics' && (
                <AnalyticsScreen
                  tasks={tasks}
                  habits={habits}
                  onNavigateTab={handleTabChange}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsScreen
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  onResetSettings={handleResetSettings}
                  onNavigateTab={handleTabChange}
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
