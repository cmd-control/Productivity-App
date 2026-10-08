import React from 'react';
import './MobileContainer.css';

interface MobileContainerProps {
  children: React.ReactNode;
}

export const MobileContainer: React.FC<MobileContainerProps> = ({ children }) => {
  return (
    <div className="mobile-viewport-wrapper">
      <div className="mobile-shell">
        {/* Top Status Bar indicator simulation for desktop */}
        <div className="phone-notch-bar" aria-hidden="true">
          <div className="phone-time">9:41</div>
          <div className="phone-notch"></div>
          <div className="phone-status-icons">
            <div className="cellular-bars">
              <span className="cellular-bar"></span>
              <span className="cellular-bar"></span>
              <span className="cellular-bar"></span>
              <span className="cellular-bar"></span>
            </div>
            <svg className="wifi-svg" viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
              <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98C20.93 5.9 16.69 4 12 4zm0 3.5c3.67 0 7.02 1.41 9.53 3.73l-2.02 2.02C17.65 11.66 14.97 10.5 12 10.5s-5.65 1.16-7.51 2.75L2.47 11.23C4.98 8.91 8.33 7.5 12 7.5zm0 5.5c2.04 0 3.91.8 5.3 2.12l-5.3 5.3-5.3-5.3C8.09 13.8 9.96 13 12 13z"/>
            </svg>
            <div className="battery-pill">
              <span className="battery-level"></span>
            </div>
          </div>
        </div>

        {/* Inner App Container */}
        <div className="mobile-content-area">
          {children}
        </div>
      </div>
    </div>
  );
};
