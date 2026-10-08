import React from 'react';
import { HabitFilterType } from '../../types/habits';
import './HabitFilterChips.css';

interface FilterOption {
  id: HabitFilterType;
  label: string;
}

const FILTERS: FilterOption[] = [
  { id: 'all', label: 'All Habits' },
  { id: 'daily', label: 'Daily' },
  { id: 'specific_days', label: 'Specific Days' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'pending', label: 'Pending Today' },
  { id: 'completed', label: 'Completed Today' },
];

interface HabitFilterChipsProps {
  activeFilter: HabitFilterType;
  onSelectFilter: (filter: HabitFilterType) => void;
}

export const HabitFilterChips: React.FC<HabitFilterChipsProps> = ({
  activeFilter,
  onSelectFilter
}) => {
  return (
    <div className="habit-filter-chips-container">
      <div className="habit-filter-chips-list">
        {FILTERS.map((filter) => {
          const isActive = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              className={`habit-filter-chip ${isActive ? 'active' : ''}`}
              onClick={() => onSelectFilter(filter.id)}
            >
              {filter.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
