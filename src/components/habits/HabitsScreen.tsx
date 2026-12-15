import React, { useState, useMemo, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { Habit, HabitFilterType, HabitInsightCard } from '../../types/habits';
import { INITIAL_HABITS } from './mockHabitsData';
import { HabitsHeader } from './HabitsHeader';
import { HabitInsightsCarousel } from './HabitInsightsCarousel';
import { HabitSegmentedControl } from './HabitSegmentedControl';
import { HabitFilterChips } from './HabitFilterChips';
import { HabitCard } from './HabitCard';
import { AddHabitModal } from './AddHabitModal';
import { useScrolled } from '../common/useScrolled';
import { getLocalDateString } from '../../utils/taskDates';
import './HabitsScreen.css';

interface HabitsScreenProps {
  habits?: Habit[];
  onHabitsChange?: React.Dispatch<React.SetStateAction<Habit[]>>;
  onOpenAnalytics?: () => void;
  onOpenSettings?: () => void;
  onModalStateChange?: (isOpen: boolean) => void;
  isAddRequested?: boolean;
  onAddHandled?: () => void;
  closeModalSignal?: number;
}

export const HabitsScreen: React.FC<HabitsScreenProps> = ({
  habits: controlledHabits,
  onHabitsChange,
  onOpenAnalytics,
  onOpenSettings,
  onModalStateChange,
  isAddRequested,
  onAddHandled,
  closeModalSignal
}) => {
  const { isScrolled, handleScroll } = useScrolled(8);
  const [internalHabits, setInternalHabits] = useState<Habit[]>(INITIAL_HABITS);
  const habits = controlledHabits || internalHabits;
  const setHabits = onHabitsChange || setInternalHabits;

  const [activeSegment, setActiveSegment] = useState<'active' | 'history'>('active');
  const [activeFilter, setActiveFilter] = useState<HabitFilterType>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  // Handle external add request from bottom nav
  useEffect(() => {
    if (isAddRequested) {
      setEditingHabit(null);
      setIsAddModalOpen(true);
      onAddHandled?.();
    }
  }, [isAddRequested, onAddHandled]);

  useEffect(() => {
    if (closeModalSignal && closeModalSignal > 0) {
      setIsAddModalOpen(false);
      setEditingHabit(null);
    }
  }, [closeModalSignal]);

  // Notify parent about modal state to hide bottom nav
  const isAnyModalOpen = isAddModalOpen || editingHabit !== null;

  useEffect(() => {
    onModalStateChange?.(isAnyModalOpen);
    return () => {
      onModalStateChange?.(false);
    };
  }, [isAnyModalOpen, onModalStateChange]);

  // Toggle habit completion today
  const handleToggleComplete = (id: string) => {
    const todayStr = getLocalDateString();
    setHabits((prevHabits) =>
      prevHabits.map((habit) => {
        if (habit.id !== id) return habit;

        const isNowCompleted = !habit.completedToday;
        const streakDelta = isNowCompleted ? 1 : -1;
        const newStreak = Math.max(0, habit.streak + streakDelta);
        const newBestStreak = Math.max(habit.bestStreak, newStreak);
        const existingDates = habit.completedDates ?? [];
        const updatedDates = isNowCompleted
          ? existingDates.includes(todayStr)
            ? existingDates
            : [...existingDates, todayStr]
          : existingDates.filter((d) => d !== todayStr);

        return {
          ...habit,
          completedToday: isNowCompleted,
          todayStatus: isNowCompleted ? 'completed' : 'pending',
          streak: newStreak,
          bestStreak: newBestStreak,
          completedDates: updatedDates
        };
      })
    );
  };

  // Add new habit
  const handleAddHabit = (
    newHabitData: Omit<Habit, 'id' | 'createdAt' | 'streak' | 'bestStreak' | 'completedToday' | 'todayStatus'>
  ) => {
    const newHabit: Habit = {
      ...newHabitData,
      id: `habit-${Date.now()}`,
      streak: 0,
      bestStreak: 0,
      completedToday: false,
      todayStatus: 'pending',
      createdAt: new Date().toISOString()
    };

    setHabits((prev) => [newHabit, ...prev]);
  };

  // Edit existing habit
  const handleUpdateHabit = (updatedHabit: Habit) => {
    setHabits((prev) =>
      prev.map((h) => (h.id === updatedHabit.id ? updatedHabit : h))
    );
  };

  // Delete habit
  const handleDeleteHabit = (habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
  };

  const handleOpenEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setIsAddModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsAddModalOpen(false);
    setEditingHabit(null);
  };

  // Dynamic Insight Cards calculated from current habits state
  const insightCards = useMemo<HabitInsightCard[]>(() => {
    const totalHabits = habits.length;
    const completedCount = habits.filter((h) => h.completedToday).length;
    const percentage = totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0;
    
    // Streaks metric
    const highStreakHabits = habits.filter((h) => h.streak >= 7).length;
    const maxStreakHabit = habits.reduce((max, h) => (h.streak > max.streak ? h : max), habits[0]);

    // Weekly/Specific days cadence
    const specificOrWeekly = habits.filter(
      (h) => h.frequency.type === 'specific_days' || h.frequency.type === 'weekly'
    ).length;

    return [
      {
        id: 'daily-cadence',
        categoryLabel: 'TODAY CADENCE',
        title: 'Daily Rhythm',
        completedCount,
        totalCount: totalHabits,
        percentageDone:
          totalHabits > 0 && percentage === 100
            ? 100
            : percentage,
        statusNote:
          totalHabits === 0
            ? 'No habits added yet.'
            : percentage === 100
              ? 'All rituals complete! Great focus.'
              : `${totalHabits - completedCount} habits remaining today.`
      },
      {
        id: 'streak-momentum',
        categoryLabel: 'MOMENTUM',
        title: 'Longest Streak',
        completedCount: maxStreakHabit ? maxStreakHabit.streak : 0,
        totalCount: maxStreakHabit ? maxStreakHabit.bestStreak : 0,
        percentageDone:
          maxStreakHabit && maxStreakHabit.bestStreak > 0
            ? Math.round((maxStreakHabit.streak / maxStreakHabit.bestStreak) * 100)
            : 0,
        statusNote: maxStreakHabit
          ? `${maxStreakHabit.name} (${maxStreakHabit.streak}d active)`
          : 'No active streaks yet.'
      },
      {
        id: 'flexible-habits',
        categoryLabel: 'WEEKLY TARGETS',
        title: 'Scheduled Rituals',
        completedCount: highStreakHabits,
        totalCount: specificOrWeekly,
        percentageDone: specificOrWeekly > 0 ? Math.min(100, Math.round((highStreakHabits / specificOrWeekly) * 100)) : 0,
        statusNote: `${specificOrWeekly} flexible & weekly habits tracking on schedule.`
      }
    ];
  }, [habits]);

  // Filtered Habits based on activeFilter and activeSegment
  const filteredHabits = useMemo(() => {
    return habits.filter((habit) => {
      if (activeFilter === 'daily') return habit.frequency.type === 'daily';
      if (activeFilter === 'specific_days') return habit.frequency.type === 'specific_days';
      if (activeFilter === 'weekly') return habit.frequency.type === 'weekly';
      if (activeFilter === 'completed') return habit.completedToday;
      if (activeFilter === 'pending') return !habit.completedToday;
      return true;
    });
  }, [habits, activeFilter]);


  return (
    <div className="habits-screen-container">
      {/* Main Scrollable Content */}
      <div className="habits-scroll-content" onScroll={handleScroll}>
        {/* Sticky Floating Frosted Glass Header */}
        <HabitsHeader
          isScrolled={isScrolled}
          onToggleFilterMenu={() => {
            setActiveFilter((prev) => (prev === 'all' ? 'pending' : 'all'));
          }}
          isFilterActive={activeFilter !== 'all'}
          onOpenAnalytics={onOpenAnalytics}
          onOpenSettings={onOpenSettings}
        />

        {/* Swipeable Quick Insights Carousel */}
        <HabitInsightsCarousel cards={insightCards} />

        {/* Lower Content (transitions smoothly) */}
        <div className="habits-lower-content">
          {/* Active / History Segmented Control & Glassy Add Habit Button */}
          <div className="habits-controls-row">
            <HabitSegmentedControl
              activeSegment={activeSegment}
              activeCount={habits.length}
              historyCount={habits.length}
              onSelectSegment={setActiveSegment}
            />
            <button
              type="button"
              className="habits-add-glass-btn"
              onClick={() => {
                setEditingHabit(null);
                setIsAddModalOpen(true);
              }}
              aria-label="Add Habit"
            >
              Add Habit
            </button>
          </div>

          {activeSegment === 'active' ? (
            <>
              {/* Filter Chips */}
              <HabitFilterChips
                activeFilter={activeFilter}
                onSelectFilter={setActiveFilter}
              />

              {/* Habit Cards List */}
              <div className="habits-card-list">
                {filteredHabits.length > 0 ? (
                  filteredHabits.map((habit) => (
                    <HabitCard
                      key={habit.id}
                      habit={habit}
                      onToggleComplete={handleToggleComplete}
                      onEdit={handleOpenEdit}
                      onDelete={(h) => handleDeleteHabit(h.id)}
                    />
                  ))
                ) : (
                  <div className="empty-habits-placeholder">
                    <Sparkles size={28} className="empty-icon" />
                    <p className="empty-title">No habits found</p>
                    <p className="empty-subtitle">
                      {activeFilter !== 'all'
                        ? 'No habits match the active filter. Try selecting "All" or tap "+ Add Habit".'
                        : 'You have not added any habits yet. Start building your cadence today.'}
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* History View */
            <div className="habits-card-list">
              <div className="habits-history-summary">
                <div className="history-stat-card">
                  <div className="history-stat-label">Total Habits</div>
                  <div className="history-stat-value">{habits.length}</div>
                  <div className="history-stat-subtext">Active in cadence</div>
                </div>
                <div className="history-stat-card">
                  <div className="history-stat-label">Max Streak</div>
                  <div className="history-stat-value">
                    {Math.max(...habits.map((h) => h.bestStreak), 0)}d
                  </div>
                  <div className="history-stat-subtext">Personal best</div>
                </div>
              </div>

              {/* Single Unified Habit History & Activity Card */}
              <div className="habits-history-activity-card">
                <div className="history-card-header">
                  <div className="history-card-title-group">
                    <span className="history-card-title">Habit Directory</span>
                    <span className="history-card-count">{habits.length}</span>
                  </div>
                  <span className="history-card-subtitle">Consistency Activity</span>
                </div>

                <div className="history-habits-list">
                  {habits.map((habit) => (
                    <div 
                      key={habit.id} 
                      className="history-habit-row"
                      onClick={() => handleOpenEdit(habit)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOpenEdit(habit);
                        }
                      }}
                      title="Click to edit habit"
                    >
                      <div className="history-habit-left">
                        <span className="history-habit-bullet" />
                        <span className="history-habit-name">{habit.name}</span>
                      </div>
                      <div className="history-habit-right">
                        {habit.streak > 0 && (
                          <span className="history-habit-streak">
                            🔥 {habit.streak}d
                          </span>
                        )}
                        <span className="history-habit-best">
                          Best {habit.bestStreak}d
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Habit Modal Sheet */}
      <AddHabitModal
        isOpen={isAnyModalOpen}
        initialHabit={editingHabit}
        onClose={handleCloseModal}
        onAddHabit={handleAddHabit}
        onUpdateHabit={handleUpdateHabit}
        onDeleteHabit={handleDeleteHabit}
      />
    </div>
  );
};
