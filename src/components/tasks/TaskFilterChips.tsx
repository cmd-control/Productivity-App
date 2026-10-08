import React from 'react';
import { TaskFilterType } from '../../types/tasks';
import './TaskFilterChips.css';

interface FilterOption {
  id: TaskFilterType;
  label: string;
}

const FILTERS: FilterOption[] = [
  { id: 'all', label: 'All' },
  { id: 'high', label: 'High Priority' },
  { id: 'due-today', label: 'Due Today' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'projects', label: 'Projects' },
  { id: 'college', label: 'College' },
];

interface TaskFilterChipsProps {
  activeFilter: TaskFilterType;
  onSelectFilter: (filter: TaskFilterType) => void;
}

export const TaskFilterChips: React.FC<TaskFilterChipsProps> = ({
  activeFilter,
  onSelectFilter
}) => {
  return (
    <div className="filter-chips-scroll-container">
      <div className="filter-chips-list">
        {FILTERS.map((filter) => {
          const isActive = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              className={`filter-chip-btn ${isActive ? 'active' : ''}`}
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
