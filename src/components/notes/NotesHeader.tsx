import React from 'react';
import { BarChart3, Settings } from 'lucide-react';
import './NotesHeader.css';

interface NotesHeaderProps {
  onToggleSearch?: () => void;
  isSearchActive?: boolean;
  onOpenAnalytics?: () => void;
  onOpenSettings?: () => void;
  isScrolled?: boolean;
}

export const NotesHeader: React.FC<NotesHeaderProps> = ({
  onOpenAnalytics,
  onOpenSettings,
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
          {onOpenSettings && (
            <button
              type="button"
              className="notes-analytics-btn"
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
