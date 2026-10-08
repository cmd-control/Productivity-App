export type NavTab = 'tasks' | 'habits' | 'notes' | 'analytics';

export interface TabConfig {
  id: NavTab;
  label: string;
  badge?: string | number;
}
