export type NavTab = 'tasks' | 'habits' | 'notes' | 'analytics' | 'settings';

export interface TabConfig {
  id: NavTab;
  label: string;
  badge?: string | number;
}
