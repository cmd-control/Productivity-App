import React from 'react';
import { SlidersHorizontal, BarChart3 } from 'lucide-react';
import './HabitsHeader.css';

interface HabitsHeaderProps {
  onToggleFilterMenu?: () => void;
  isFilterActive?: boolean;
  onOpenAnalytics?: () => void;
  isScrolled?: boolean;
}

export const HabitsHeader: React.FC<HabitsHeaderProps> = ({
  onToggleFilterMenu,
  isFilterActive = false,
  onOpenAnalytics,
  isScrolled = false
}) => {
  return (
    <header className={`habits-header ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="habits-header-content">
        <div>
          <span className="habits-category-kicker">CONSISTENCY</span>
          <h1 className="habits-main-title">Habits</h1>
        </div>
        <div className="habits-header-actions">
          {onOpenAnalytics && (
            <button
              type="button"
              className="habits-analytics-btn"
              onClick={onOpenAnalytics}
              aria-label="View Analytics"
              title="Analytics"
            >
              <BarChart3 size={18} />
            </button>
          )}
          <button
            type="button"
            className={`habits-filter-btn ${isFilterActive ? 'active' : ''}`}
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
