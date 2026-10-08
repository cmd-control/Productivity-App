import React, { useState, useRef, useEffect } from 'react';
import { Check, Flame, Calendar, MoreVertical, Edit3, Trash2 } from 'lucide-react';
import { Habit } from '../../types/habits';
import './HabitCard.css';

interface HabitCardProps {
  habit: Habit;
  onToggleComplete: (id: string) => void;
  onEdit?: (habit: Habit) => void;
  onDelete?: (habit: Habit) => void;
}

export const HabitCard: React.FC<HabitCardProps> = ({ 
  habit, 
  onToggleComplete, 
  onEdit,
  onDelete 
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  const formatFrequency = () => {
    if (habit.frequency.type === 'daily') {
      return 'Daily';
    }
    if (habit.frequency.type === 'specific_days' && habit.frequency.days) {
      return habit.frequency.days.join(', ');
    }
    if (habit.frequency.type === 'weekly') {
      return habit.frequency.targetDaysPerWeek ? `${habit.frequency.targetDaysPerWeek}x / wk` : 'Weekly';
    }
    return 'Regular';
  };

  return (
    <div
      className={`habit-tile-card ${habit.completedToday ? 'is-completed' : ''} ${isMenuOpen ? 'menu-open' : ''}`}
      onClick={() => onEdit?.(habit)}
    >
      {/* Top Header Row: Streak / Cadence Badge & 3-Dot Actions */}
      <div className="habit-tile-header">
        <span className={`habit-tile-streak ${habit.streak > 0 ? 'active-streak' : ''}`}>
          <Flame size={11} className="streak-icon" />
          <span>{habit.streak}d streak</span>
        </span>

        {/* 3-Dots Action Menu */}
        <div className="habit-menu-wrapper" ref={menuRef} onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className={`habit-tile-menu-btn ${isMenuOpen ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setIsMenuOpen((prev) => !prev);
            }}
            aria-label="Habit options menu"
            title="Options"
          >
            <MoreVertical size={15} />
          </button>

          {isMenuOpen && (
            <>
              <div
                className="habit-menu-backdrop"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(false);
                }}
              />
              <div
                className="habit-card-dropdown-menu"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="habit-menu-item"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onEdit?.(habit);
                  }}
                >
                  <Edit3 size={14} className="menu-item-icon" />
                  <span>Edit Habit</span>
                </button>

                {onDelete && (
                  <button
                    type="button"
                    className="habit-menu-item delete-item"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMenuOpen(false);
                      onDelete(habit);
                    }}
                  >
                    <Trash2 size={14} className="menu-item-icon" />
                    <span>Delete Habit</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Core Body: Habit Name & Category Tag */}
      <div className="habit-tile-body">
        <h3 className="habit-tile-title" title={habit.name}>
          {habit.name}
        </h3>
        <span className="habit-tile-category">{habit.category}</span>
      </div>

      {/* Bottom Footer: Frequency Indicator & Tactile Checkbox */}
      <div className="habit-tile-footer">
        <div className={`habit-tile-cadence ${habit.completedToday ? 'completed' : ''}`}>
          <Calendar size={12} className="cadence-icon" />
          <span className="cadence-text">
            {habit.completedToday ? 'Done today' : formatFrequency()}
          </span>
        </div>

        {/* Tactile Completion Checkbox */}
        <button
          type="button"
          className={`habit-tile-checkbox ${habit.completedToday ? 'checked' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleComplete(habit.id);
          }}
          aria-label={habit.completedToday ? 'Mark habit as uncompleted' : 'Mark habit as completed today'}
        >
          {habit.completedToday && <Check size={13} strokeWidth={3} />}
        </button>
      </div>
    </div>
  );
};

