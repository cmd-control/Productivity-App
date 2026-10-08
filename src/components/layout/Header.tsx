import React from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import './Header.css';

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle }) => {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });

  return (
    <header className="app-header">
      <div className="header-top-row">
        <div className="brand-badge">
          <Sparkles size={14} className="brand-icon" />
          <span>Productivity</span>
        </div>
        <div className="privacy-badge">
          <ShieldCheck size={13} className="privacy-icon" />
          <span>100% Local</span>
        </div>
      </div>
      <div className="header-main-row">
        <div>
          <h1 className="header-title">{title}</h1>
          {subtitle && <p className="header-subtitle">{subtitle}</p>}
        </div>
        <div className="header-date-pill">
          {today}
        </div>
      </div>
    </header>
  );
};
