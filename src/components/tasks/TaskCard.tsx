import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Check, AlertTriangle, Clock, Calendar, MoreVertical, Edit3, Trash2 } from 'lucide-react';
import { Task } from '../../types/tasks';
import {
  isTaskOverdue,
  isTaskDueToday,
  isTaskDueTomorrow,
  formatReadableDate
} from '../../utils/taskDates';
import './TaskCard.css';

interface TaskCardProps {
  task: Task;
  onToggleComplete: (id: string) => void;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ 
  task, 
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

  const isOverdue = isTaskOverdue(task.dueDate, task.isCompleted);
  const isDueToday = isTaskDueToday(task.dueDate, task.isCompleted);
  const isDueTomorrow = isTaskDueTomorrow(task.dueDate, task.isCompleted);

  // Status type for styling and deadline badge
  const statusType = useMemo(() => {
    if (task.isCompleted) return 'completed';
    if (!task.dueDate) return 'no-deadline';
    if (isOverdue) return 'overdue';
    if (isDueToday) return 'due-today';
    if (isDueTomorrow) return 'due-tomorrow';
    return 'upcoming';
  }, [task.isCompleted, task.dueDate, isOverdue, isDueToday, isDueTomorrow]);

  // Format compact deadline text based directly on real task date values
  const getCompactDeadline = () => {
    if (!task.dueDate) {
      return 'No deadline';
    }
    if (isOverdue) return 'Overdue';
    if (isDueToday) return 'Today';
    if (isDueTomorrow) return 'Tomorrow';
    return formatReadableDate(task.dueDate);
  };

  const deadlineTooltip = task.dueDate
    ? `Due: ${formatReadableDate(task.dueDate)} (Start: ${formatReadableDate(task.startDate)})`
    : `Started: ${formatReadableDate(task.startDate)} (No deadline)`;

  return (
    <div
      className={`task-tile-card ${isOverdue ? 'is-overdue' : ''} ${task.isCompleted ? 'is-completed' : ''} ${isMenuOpen ? 'menu-open' : ''}`}
      onClick={() => onEdit?.(task)}
    >
      {/* Top Header Row: Priority Badge & 3-Dot Actions */}
      <div className="task-tile-header">
        <span className={`task-tile-priority priority-${task.priority.toLowerCase()}`}>
          {task.priority}
        </span>

        {/* 3-Dots Action Menu */}
        <div className="task-menu-wrapper" ref={menuRef} onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className={`task-tile-menu-btn ${isMenuOpen ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setIsMenuOpen((prev) => !prev);
            }}
            aria-label="Task options menu"
            title="Options"
          >
            <MoreVertical size={15} />
          </button>

          {isMenuOpen && (
            <>
              <div
                className="task-menu-backdrop"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(false);
                }}
              />
              <div
                className="task-card-dropdown-menu"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="task-menu-item"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onEdit?.(task);
                  }}
                >
                  <Edit3 size={14} className="menu-item-icon" />
                  <span>Edit Task</span>
                </button>

                {onDelete && (
                  <button
                    type="button"
                    className="task-menu-item delete-item"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMenuOpen(false);
                      onDelete(task);
                    }}
                  >
                    <Trash2 size={14} className="menu-item-icon" />
                    <span>Delete Task</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Core Body: Task Title (Strongest element, max 2 lines) & Category Tag */}
      <div className="task-tile-body">
        <h3 className="task-tile-title" title={task.title}>
          {task.title}
        </h3>
        <span className="task-tile-category">{task.category}</span>
      </div>

      {/* Bottom Footer: Compact Deadline & Tactile Checkbox */}
      <div className="task-tile-footer">
        <div
          className={`task-tile-deadline ${statusType} ${task.isCompleted ? 'completed' : ''}`}
          title={deadlineTooltip}
        >
          {isOverdue ? (
            <AlertTriangle size={12} className="deadline-icon overdue" />
          ) : (isDueToday || isDueTomorrow) && !task.isCompleted ? (
            <Clock size={12} className="deadline-icon urgent" />
          ) : (
            <Calendar size={12} className="deadline-icon" />
          )}
          <span className="deadline-text">
            {task.isCompleted ? 'Done' : getCompactDeadline()}
          </span>
        </div>

        {/* Tactile Completion Checkbox */}
        <button
          type="button"
          className={`task-tile-checkbox ${task.isCompleted ? 'checked' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleComplete(task.id);
          }}
          aria-label={task.isCompleted ? 'Mark task as active' : 'Mark task as completed'}
        >
          {task.isCompleted && <Check size={13} strokeWidth={3} />}
        </button>
      </div>
    </div>
  );
};
