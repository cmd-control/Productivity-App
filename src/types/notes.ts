export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  isPinned?: boolean;
}

export type NoteSegment = 'all' | 'pinned';
export type NoteFilterType = 'all' | 'pinned' | 'recent';

export interface NoteInsightCard {
  id: string;
  categoryLabel: string;
  title: string;
  completedCount: number;
  totalCount: number;
  percentageDone: number;
  statusNote: string;
}
