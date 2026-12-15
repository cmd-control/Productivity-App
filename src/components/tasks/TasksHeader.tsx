import React from 'react';
import { BarChart3, Settings } from 'lucide-react';
import './TasksHeader.css';

interface TasksHeaderProps {
  onToggleFilterMenu?: () => void;
  isFilterActive?: boolean;
  onOpenAnalytics?: () => void;
  onOpenSettings?: () => void;
  isScrolled?: boolean;
}

export const TasksHeader: React.FC<TasksHeaderProps> = ({
  onOpenAnalytics,
  onOpenSettings,
  isScrolled = false
}) => {
  return (
    <header className={`tasks-header ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="tasks-header-content">
        <div>
          <span className="tasks-category-kicker">PRODUCTIVITY</span>
          <h1 className="tasks-main-title">Tasks</h1>
        </div>
        <div className="tasks-header-actions">
          {onOpenAnalytics && (
            <button
              type="button"
              className="tasks-analytics-btn"
              onClick={onOpenAnalytics}
              aria-label="View Analytics"
              title="Analytics"
            >
              <BarChart3 size={18} />
            </button>
          )}
          {onOpenSettings && (
            <button
              type="button"
              className="tasks-analytics-btn"
              onClick={onOpenSettings}
              aria-label="Settings"
              title="Settings"
            >
              <Settings size={18} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
