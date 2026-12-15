export type PriorityLevel = 'High' | 'Medium' | 'Low';

export type TaskCategory = string;

export type TaskFilterType = 'all' | 'high' | 'due-today' | 'overdue' | 'projects' | 'college';

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: PriorityLevel;
  category: TaskCategory;
  startDate: string; // Local calendar date in YYYY-MM-DD format
  dueDate: string | null; // null means no deadline
  dateRange: string;
  isCompleted: boolean;
  dueDateStatus?: {
    type: 'overdue' | 'due-today' | 'due-tomorrow' | 'upcoming';
    label: string;
    sublabel?: string;
  };
  createdAt: string;
  completedAt?: string;
}

export interface InsightCardData {
  id: string;
  categoryLabel: string;
  title: string;
  completedCount: number;
  totalCount: number;
  percentageDone: number;
  statusNote: string;
}
