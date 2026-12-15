import React, { useState, useMemo, useEffect } from 'react';
import { ListFilter } from 'lucide-react';
import { Task, TaskFilterType, InsightCardData } from '../../types/tasks';
import { INITIAL_TASKS } from './mockData';
import {
  isTaskOverdue,
  isTaskDueToday,
  getDueDateStatus
} from '../../utils/taskDates';
import { TasksHeader } from './TasksHeader';
import { QuickInsightsCarousel } from './QuickInsightsCarousel';
import { SegmentedControl, TaskSegment } from './SegmentedControl';
import { TaskFilterChips } from './TaskFilterChips';
import { TaskCard } from './TaskCard';
import { AddTaskModal } from './AddTaskModal';
import { useScrolled } from '../common/useScrolled';
import './TasksScreen.css';

interface TasksScreenProps {
  tasks?: Task[];
  onTasksChange?: React.Dispatch<React.SetStateAction<Task[]>>;
  onOpenAnalytics?: () => void;
  onOpenSettings?: () => void;
  onModalStateChange?: (isOpen: boolean) => void;
  isAddRequested?: boolean;
  onAddHandled?: () => void;
  closeModalSignal?: number;
}

export const TasksScreen: React.FC<TasksScreenProps> = ({
  tasks: controlledTasks,
  onTasksChange,
  onOpenAnalytics,
  onOpenSettings,
  onModalStateChange,
  isAddRequested,
  onAddHandled,
  closeModalSignal
}) => {
  const { isScrolled, handleScroll } = useScrolled(8);
  const [internalTasks, setInternalTasks] = useState<Task[]>(INITIAL_TASKS);
  const tasks = controlledTasks || internalTasks;
  const setTasks = onTasksChange || setInternalTasks;

  const [activeSegment, setActiveSegment] = useState<TaskSegment>('active');
  const [activeFilter, setActiveFilter] = useState<TaskFilterType>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Handle external add request from bottom nav
  useEffect(() => {
    if (isAddRequested) {
      setEditingTask(null);
      setIsAddModalOpen(true);
      onAddHandled?.();
    }
  }, [isAddRequested, onAddHandled]);

  useEffect(() => {
    if (closeModalSignal && closeModalSignal > 0) {
      setIsAddModalOpen(false);
      setEditingTask(null);
    }
  }, [closeModalSignal]);

  // Notify parent component about modal/bottom sheet state to hide/show bottom nav
  const isAnyModalOpen = isAddModalOpen || editingTask !== null;

  useEffect(() => {
    onModalStateChange?.(isAnyModalOpen);
    return () => {
      onModalStateChange?.(false);
    };
  }, [isAnyModalOpen, onModalStateChange]);

  // Active / Completed lists
  const activeTasks = useMemo(() => tasks.filter((t) => !t.isCompleted), [tasks]);
  const completedTasks = useMemo(() => tasks.filter((t) => t.isCompleted), [tasks]);

  // Compute live insights cards using actual dates
  const dynamicInsightCards: InsightCardData[] = useMemo(() => {
    const total = tasks.length;
    const completed = completedTasks.length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    const overdueCount = activeTasks.filter((t) => isTaskOverdue(t.dueDate, t.isCompleted)).length;
    const highPriorityCount = activeTasks.filter((t) => t.priority === 'High').length;
    const dueTodayCount = activeTasks.filter((t) => isTaskDueToday(t.dueDate, t.isCompleted)).length;

    return [
      {
        id: 'today-progress',
        categoryLabel: 'EXECUTION',
        title: "Today's Progress",
        completedCount: completed,
        totalCount: total,
        percentageDone: percentage,
        statusNote: `${activeTasks.length} tasks remaining • ${overdueCount} overdue`
      },
      {
        id: 'priority-focus',
        categoryLabel: 'PRIORITY',
        title: 'High Priority',
        completedCount: tasks.filter((t) => t.priority === 'High' && t.isCompleted).length,
        totalCount: tasks.filter((t) => t.priority === 'High').length,
        percentageDone:
          tasks.filter((t) => t.priority === 'High').length > 0
            ? Math.round(
                (tasks.filter((t) => t.priority === 'High' && t.isCompleted).length /
                  tasks.filter((t) => t.priority === 'High').length) *
                  100
              )
            : 0,
        statusNote: `${highPriorityCount} high-priority tasks active`
      },
      {
        id: 'due-today-focus',
        categoryLabel: 'SCHEDULE',
        title: 'Due Today',
        completedCount: 0,
        totalCount: dueTodayCount,
        percentageDone: 0,
        statusNote: `${dueTodayCount} tasks due today`
      }
    ];
  }, [tasks, completedTasks, activeTasks]);

  // Filter tasks based on segment and chip selection using actual task dates
  const displayedTasks = useMemo(() => {
    const baseList = activeSegment === 'active' ? activeTasks : completedTasks;

    if (activeFilter === 'all') return baseList;
    if (activeFilter === 'high') return baseList.filter((t) => t.priority === 'High');
    if (activeFilter === 'due-today') return baseList.filter((t) => isTaskDueToday(t.dueDate, t.isCompleted));
    if (activeFilter === 'overdue') return baseList.filter((t) => isTaskOverdue(t.dueDate, t.isCompleted));
    if (activeFilter === 'projects') return baseList.filter((t) => t.category === 'Projects');
    if (activeFilter === 'college') return baseList.filter((t) => t.category === 'College');

    return baseList;
  }, [activeSegment, activeTasks, completedTasks, activeFilter]);

  // Toggle task completion, preserving DB consistency (completedAt and dueDateStatus)
  const handleToggleComplete = (id: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id === id) {
          const nextCompleted = !task.isCompleted;
          return {
            ...task,
            isCompleted: nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : undefined,
            dueDateStatus: nextCompleted ? undefined : getDueDateStatus(task.dueDate)
          };
        }
        return task;
      })
    );
  };

  // Add new task
  const handleAddTask = (newTaskData: Omit<Task, 'id' | 'createdAt'>) => {
    const newTask: Task = {
      ...newTaskData,
      id: `task-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    setTasks((prev) => [newTask, ...prev]);
    setActiveSegment('active');
  };

  // Edit existing task
  const handleUpdateTask = (updatedTask: Task) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === updatedTask.id ? updatedTask : task))
    );
  };

  // Delete task
  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
  };

  const handleOpenEdit = (task: Task) => {
    setEditingTask(task);
    setIsAddModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsAddModalOpen(false);
    setEditingTask(null);
  };

  return (
    <div className="tasks-screen-container">
      {/* Scrollable Tasks Body */}
      <div className="tasks-scroll-content" onScroll={handleScroll}>
        {/* Sticky Floating Frosted Glass Header */}
        <TasksHeader
          isScrolled={isScrolled}
          onToggleFilterMenu={() => setActiveFilter('all')}
          isFilterActive={activeFilter !== 'all'}
          onOpenAnalytics={onOpenAnalytics}
          onOpenSettings={onOpenSettings}
        />

        {/* Quick Insights Swipeable Cards */}
        <QuickInsightsCarousel cards={dynamicInsightCards} />

        {/* Lower Content (transitions smoothly) */}
        <div className="tasks-lower-content">
          {/* Active / Completed Segmented Control & Glassy Add Tasks Button */}
          <div className="tasks-controls-row">
            <SegmentedControl
              activeSegment={activeSegment}
              activeCount={activeTasks.length}
              completedCount={completedTasks.length}
              onSelectSegment={setActiveSegment}
            />
            <button
              type="button"
              className="tasks-add-glass-btn"
              onClick={() => {
                setEditingTask(null);
                setIsAddModalOpen(true);
              }}
              aria-label="Add Tasks"
            >
              Add Tasks
            </button>
          </div>

          {/* Filter Chips */}
          <TaskFilterChips
            activeFilter={activeFilter}
            onSelectFilter={setActiveFilter}
          />

          {/* Task Cards List */}
          <div className="tasks-card-list">
            {displayedTasks.length > 0 ? (
              displayedTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggleComplete={handleToggleComplete}
                  onEdit={handleOpenEdit}
                  onDelete={(t) => handleDeleteTask(t.id)}
                />
              ))
            ) : (
              <div className="empty-tasks-placeholder">
                <ListFilter size={28} className="empty-icon" />
                <p className="empty-title">No tasks found</p>
                <p className="empty-subtitle">
                  {activeSegment === 'active'
                    ? 'Try selecting a different filter or tap "+ Add Task" to create one.'
                    : 'No completed tasks matching this filter.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Task Modal Sheet */}
      <AddTaskModal
        isOpen={isAnyModalOpen}
        initialTask={editingTask}
        onClose={handleCloseModal}
        onAddTask={handleAddTask}
        onUpdateTask={handleUpdateTask}
        onDeleteTask={handleDeleteTask}
      />
    </div>
  );
};
