import React from 'react';
import { CheckSquare, Flame, FileText, BarChart3, Settings, Layers, Sparkles } from 'lucide-react';
import { NavTab } from '../../types/navigation';
import './PlaceholderView.css';

interface PlaceholderViewProps {
  activeTab: NavTab;
}

const TAB_DETAILS: Record<NavTab, {
  title: string;
  tagline: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  accentColor: string;
  tags: string[];
  description: string;
}> = {
  tasks: {
    title: 'Tasks Hub',
    tagline: 'Streamlined task execution',
    icon: CheckSquare,
    accentColor: 'indigo',
    tags: ['Daily Priorities', 'Smart Due Dates', 'Subtasks', 'Quick Capture'],
    description: 'Designed for rapid single-user task management without clutter or network lag.'
  },
  habits: {
    title: 'Habits Tracker',
    tagline: 'Consistency & streak building',
    icon: Flame,
    accentColor: 'amber',
    tags: ['Streak Counters', 'Daily Cadence', 'Milestones', 'Haptic Check-in'],
    description: 'Visual habit chains built for personal daily discipline and accountability.'
  },
  notes: {
    title: 'Personal Notes',
    tagline: 'General thoughts & knowledge',
    icon: FileText,
    accentColor: 'teal',
    tags: ['Quick Capture', 'Live Search', 'Rich Notes', 'Instant Edit'],
    description: 'Personal single-user scratchpad and knowledge base with instant search and local state.'
  },
  analytics: {
    title: 'Productivity Analytics',
    tagline: 'Personal performance insights',
    icon: BarChart3,
    accentColor: 'emerald',
    tags: ['Weekly Trends', 'Habit Heatmaps', 'Completion Velocity', 'Focus Stats'],
    description: 'Private, on-device data analytics generated directly from your local logs.'
  },
  settings: {
    title: 'Settings',
    tagline: 'Workspace & preferences',
    icon: Settings,
    accentColor: 'amber',
    tags: ['Profile', 'Workspace', 'Planning', 'Appearance'],
    description: 'Manage your account, workspace, and application preferences.'
  }
};

export const PlaceholderView: React.FC<PlaceholderViewProps> = ({ activeTab }) => {
  const current = TAB_DETAILS[activeTab];
  const Icon = current.icon;

  return (
    <div className="placeholder-container">
      <div className={`tab-card accent-${current.accentColor}`}>
        <div className="tab-card-header">
          <div className="tab-icon-badge">
            <Icon size={24} />
          </div>
          <div className="tab-badge-pill">
            <Sparkles size={12} />
            <span>Ready for Stitch UI</span>
          </div>
        </div>

        <h2 className="tab-heading">{current.title}</h2>
        <p className="tab-tagline">{current.tagline}</p>
        <p className="tab-description">{current.description}</p>

        <div className="tab-tags-grid">
          {current.tags.map((tag) => (
            <span key={tag} className="feature-chip">
              <Layers size={12} className="chip-icon" />
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="system-ready-card">
        <div className="system-status-row">
          <div className="status-indicator-live">
            <span className="pulsing-dot"></span>
            <span className="status-text">Project Foundation Active</span>
          </div>
          <span className="build-version">v0.1.0</span>
        </div>
        <p className="system-note">
          Dark theme tokens, navigation system, and mobile viewport are verified and ready for gradual Stitch design implementation.
        </p>
      </div>
    </div>
  );
};
