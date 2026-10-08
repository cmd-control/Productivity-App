import React from 'react';
import './SegmentedControl.css';

export type TaskSegment = 'active' | 'completed';

interface SegmentedControlProps {
  activeSegment: TaskSegment;
  activeCount: number;
  completedCount: number;
  onSelectSegment: (segment: TaskSegment) => void;
}

export const SegmentedControl: React.FC<SegmentedControlProps> = ({
  activeSegment,
  activeCount,
  completedCount,
  onSelectSegment
}) => {
  return (
    <div className="segmented-control-container">
      <div className="segmented-control-track">
        <button
          className={`segment-btn ${activeSegment === 'active' ? 'active' : ''}`}
          onClick={() => onSelectSegment('active')}
        >
          Active ({activeCount})
        </button>
        <button
          className={`segment-btn ${activeSegment === 'completed' ? 'active' : ''}`}
          onClick={() => onSelectSegment('completed')}
        >
          Completed ({completedCount})
        </button>
      </div>
    </div>
  );
};
