import { useState } from 'react';
import { MobileContainer } from './components/layout/MobileContainer';
import { BottomNav } from './components/layout/BottomNav';
import { TasksScreen } from './components/tasks/TasksScreen';
import { HabitsScreen } from './components/habits/HabitsScreen';
import { NotesScreen } from './components/notes/NotesScreen';
import { AnalyticsScreen } from './components/analytics/AnalyticsScreen';
import { INITIAL_TASKS } from './components/tasks/mockData';
import { INITIAL_HABITS } from './components/habits/mockHabitsData';
import { INITIAL_NOTES } from './components/notes/mockNotesData';
import { Task } from './types/tasks';
import { Habit } from './types/habits';
import { Note } from './types/notes';
import { NavTab } from './types/navigation';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('tasks');
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [habits, setHabits] = useState<Habit[]>(INITIAL_HABITS);
  const [notes, setNotes] = useState<Note[]>(INITIAL_NOTES);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddRequested, setIsAddRequested] = useState(false);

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
    const newNote: Note = {
      id: `note-${Date.now()}`,
      title: noteData.title,
      content: noteData.content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setNotes((prev) => [newNote, ...prev]);
  };

  const handleUpdateNote = (id: string, noteData: { title: string; content: string }) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              title: noteData.title,
              content: noteData.content,
              updatedAt: new Date().toISOString()
            }
          : n
      )
    );
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleTogglePinNote = (id: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isPinned: !n.isPinned } : n))
    );
  };

  return (
    <MobileContainer>
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
        <div key={activeTab} className="tab-shuttle-bounce">
          {activeTab === 'tasks' && (
            <TasksScreen 
              tasks={tasks}
              onTasksChange={setTasks}
              onOpenAnalytics={handleOpenAnalytics}
              onModalStateChange={setIsModalOpen}
              isAddRequested={isAddRequested}
              onAddHandled={() => setIsAddRequested(false)}
            />
          )}
          {activeTab === 'habits' && (
            <HabitsScreen 
              habits={habits}
              onHabitsChange={setHabits}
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
    </MobileContainer>
  );
}

export default App;
