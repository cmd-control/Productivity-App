import React from 'react';
import { SlidersHorizontal, BarChart3 } from 'lucide-react';
import './NotesHeader.css';

interface NotesHeaderProps {
  onToggleSearch?: () => void;
  isSearchActive?: boolean;
  onOpenAnalytics?: () => void;
  isScrolled?: boolean;
}

export const NotesHeader: React.FC<NotesHeaderProps> = ({
  onToggleSearch,
  isSearchActive = false,
  onOpenAnalytics,
  isScrolled = false
}) => {
  return (
    <header className={`notes-header-bar ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="notes-header-content">
        <div>
          <span className="notes-category-kicker">KNOWLEDGE</span>
          <h1 className="notes-main-title">Notes</h1>
        </div>
        <div className="notes-header-actions">
          {onOpenAnalytics && (
            <button
              type="button"
              className="notes-analytics-btn"
              onClick={onOpenAnalytics}
              aria-label="View Analytics"
              title="Analytics"
            >
              <BarChart3 size={18} />
            </button>
          )}
          <button
            type="button"
            className={`notes-filter-btn ${isSearchActive ? 'active' : ''}`}
            onClick={onToggleSearch}
            aria-label="Search & Filter"
            title="Search & Filter"
          >
            <SlidersHorizontal size={18} />
            {isSearchActive && <span className="notes-filter-active-dot" />}
          </button>
        </div>
      </div>
    </header>
  );
};
