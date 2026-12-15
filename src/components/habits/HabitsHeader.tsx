import React from 'react';
import { BarChart3, Settings } from 'lucide-react';
import './HabitsHeader.css';

interface HabitsHeaderProps {
  onToggleFilterMenu?: () => void;
  isFilterActive?: boolean;
  onOpenAnalytics?: () => void;
  onOpenSettings?: () => void;
  isScrolled?: boolean;
}

export const HabitsHeader: React.FC<HabitsHeaderProps> = ({
  onOpenAnalytics,
  onOpenSettings,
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
          {onOpenSettings && (
            <button
              type="button"
              className="habits-analytics-btn"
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
