import React from 'react';
import './HabitSegmentedControl.css';

export type HabitSegment = 'active' | 'history';

interface HabitSegmentedControlProps {
  activeSegment: HabitSegment;
  activeCount: number;
  historyCount: number;
  onSelectSegment: (segment: HabitSegment) => void;
}

export const HabitSegmentedControl: React.FC<HabitSegmentedControlProps> = ({
  activeSegment,
  activeCount,
  historyCount,
  onSelectSegment
}) => {
  return (
    <div className="habit-segmented-container">
      <div className="habit-segmented-track">
        <button
          className={`habit-segment-btn ${activeSegment === 'active' ? 'active' : ''}`}
          onClick={() => onSelectSegment('active')}
        >
          Active ({activeCount})
        </button>
        <button
          className={`habit-segment-btn ${activeSegment === 'history' ? 'active' : ''}`}
          onClick={() => onSelectSegment('history')}
        >
          History ({historyCount})
        </button>
      </div>
    </div>
  );
};
