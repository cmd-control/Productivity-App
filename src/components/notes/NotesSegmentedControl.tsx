import React from 'react';
import { NoteSegment } from '../../types/notes';
import './NotesSegmentedControl.css';

interface NotesSegmentedControlProps {
  activeSegment: NoteSegment;
  allCount: number;
  pinnedCount: number;
  onSelectSegment: (segment: NoteSegment) => void;
}

export const NotesSegmentedControl: React.FC<NotesSegmentedControlProps> = ({
  activeSegment,
  allCount,
  pinnedCount,
  onSelectSegment
}) => {
  return (
    <div className="notes-segmented-control-container">
      <div className="notes-segmented-control-track">
        <button
          type="button"
          className={`notes-segment-btn ${activeSegment === 'all' ? 'active' : ''}`}
          onClick={() => onSelectSegment('all')}
        >
          All Notes ({allCount})
        </button>
        <button
          type="button"
          className={`notes-segment-btn ${activeSegment === 'pinned' ? 'active' : ''}`}
          onClick={() => onSelectSegment('pinned')}
        >
          Pinned ({pinnedCount})
        </button>
      </div>
    </div>
  );
};
