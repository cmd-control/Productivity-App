import React from 'react';
import { SlidersHorizontal, BarChart3 } from 'lucide-react';
import './TasksHeader.css';

interface TasksHeaderProps {
  onToggleFilterMenu?: () => void;
  isFilterActive?: boolean;
  onOpenAnalytics?: () => void;
  isScrolled?: boolean;
}

export const TasksHeader: React.FC<TasksHeaderProps> = ({
  onToggleFilterMenu,
  isFilterActive = false,
  onOpenAnalytics,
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
          <button
            type="button"
            className={`tasks-filter-btn ${isFilterActive ? 'active' : ''}`}
            onClick={onToggleFilterMenu}
            aria-label="Filter & Settings"
            title="Filter & Settings"
          >
            <SlidersHorizontal size={18} />
            {isFilterActive && <span className="filter-active-dot" />}
          </button>
        </div>
      </div>
    </header>
  );
};
