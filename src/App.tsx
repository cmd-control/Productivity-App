import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MobileContainer } from './components/layout/MobileContainer';
import { BottomNav } from './components/layout/BottomNav';
import { AuthScreen } from './components/auth/AuthScreen';
import { TasksScreen } from './components/tasks/TasksScreen';
import { HabitsScreen } from './components/habits/HabitsScreen';
import { NotesScreen } from './components/notes/NotesScreen';
import { AnalyticsScreen } from './components/analytics/AnalyticsScreen';
import { Task } from './types/tasks';
import { Habit } from './types/habits';
import { Note } from './types/notes';
import { NavTab } from './types/navigation';
import {
  ensureSupabaseSession,
  getStoredAuthState,
  setStoredAuthState,
  verifyAppPin,
} from './services/authService';
import { storageFallback } from './services/storageFallback';
import {
  isUuid,
  loadWorkspaceData,
  syncHabitDiff,
  syncTaskDiff,
} from './services/workspaceSync';
import * as notesService from './services/notesService';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('habits');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(getStoredAuthState);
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
    const isValid = await verifyAppPin(pin);
    if (isValid) {
      setAuthError(null);
      setStoredAuthState(true);
      setIsAuthenticated(true);
      return true;
    }

    setAuthError('Incorrect PIN. Please try again.');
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
        />
      ) : (
        <>
          <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
            <div key={activeTab} className="tab-shuttle-bounce">
              {activeTab === 'tasks' && (
                <TasksScreen
                  tasks={tasks}
                  onTasksChange={handleTasksChange}
                  onOpenAnalytics={handleOpenAnalytics}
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
            </div>
          </main>

          {!isModalOpen && (
            <BottomNav
              activeTab={activeTab}
              onTabChange={handleTabChange}
              onAddClick={handleAddClick}
            />
          )}
        </>
      )}
    </MobileContainer>
  );
}

export default App;
