import { Task, InsightCardData } from '../../types/tasks';

export const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Work on SIH Project',
    priority: 'High',
    category: 'Projects',
    dateRange: 'Sep 10 → Sep 12',
    isCompleted: false,
    dueDateStatus: {
      type: 'overdue',
      label: 'Overdue by 1 day',
      sublabel: 'Tap box to check'
    },
    createdAt: '2026-09-10T09:00:00.000Z'
  },
  {
    id: 'task-2',
    title: 'Complete DBMS Assignment',
    priority: 'High',
    category: 'College',
    dateRange: 'Sep 12 → Sep 13',
    isCompleted: false,
    dueDateStatus: {
      type: 'due-tomorrow',
      label: 'Due Tomorrow',
      sublabel: 'Priority Focus'
    },
    createdAt: '2026-09-12T10:00:00.000Z'
  },
  {
    id: 'task-3',
    title: 'Study DSA',
    priority: 'High',
    category: 'College',
    dateRange: 'Sep 12 → Sep 15',
    isCompleted: false,
    dueDateStatus: {
      type: 'upcoming',
      label: 'Due in 3 days',
      sublabel: 'Sep 15'
    },
    createdAt: '2026-09-12T11:30:00.000Z'
  },
  {
    id: 'task-4',
    title: 'Practice Flute',
    priority: 'Medium',
    category: 'Personal',
    dateRange: 'Sep 12 → Sep 14',
    isCompleted: false,
    dueDateStatus: {
      type: 'due-today',
      label: 'Due Today',
      sublabel: 'Evening Habit'
    },
    createdAt: '2026-09-12T14:00:00.000Z'
  },
  // Completed Tasks to populate the Completed tab (12 items)
  {
    id: 'task-c1',
    title: 'Submit OS Lab Report',
    priority: 'High',
    category: 'College',
    dateRange: 'Sep 08 → Sep 10',
    isCompleted: true,
    createdAt: '2026-09-08T08:00:00.000Z',
    completedAt: '2026-09-10T16:45:00.000Z'
  },
  {
    id: 'task-c2',
    title: 'Design Stitch UI components',
    priority: 'High',
    category: 'Projects',
    dateRange: 'Sep 09 → Sep 11',
    isCompleted: true,
    createdAt: '2026-09-09T09:15:00.000Z',
    completedAt: '2026-09-11T18:20:00.000Z'
  },
  {
    id: 'task-c3',
    title: 'Setup Git Repository',
    priority: 'Medium',
    category: 'Projects',
    dateRange: 'Sep 07 → Sep 08',
    isCompleted: true,
    createdAt: '2026-09-07T11:00:00.000Z',
    completedAt: '2026-09-08T14:10:00.000Z'
  },
  {
    id: 'task-c4',
    title: 'Review Linear Algebra Notes',
    priority: 'Medium',
    category: 'College',
    dateRange: 'Sep 06 → Sep 08',
    isCompleted: true,
    createdAt: '2026-09-06T13:00:00.000Z',
    completedAt: '2026-09-08T19:00:00.000Z'
  },
  {
    id: 'task-c5',
    title: 'Clean workspace & setup IDE',
    priority: 'Low',
    category: 'Personal',
    dateRange: 'Sep 05 → Sep 06',
    isCompleted: true,
    createdAt: '2026-09-05T10:00:00.000Z',
    completedAt: '2026-09-06T11:30:00.000Z'
  },
  {
    id: 'task-c6',
    title: 'Team Sync for SIH submission',
    priority: 'High',
    category: 'Projects',
    dateRange: 'Sep 08 → Sep 09',
    isCompleted: true,
    createdAt: '2026-09-08T15:00:00.000Z',
    completedAt: '2026-09-09T16:00:00.000Z'
  },
  {
    id: 'task-c7',
    title: 'Review Database Schema ER diagram',
    priority: 'High',
    category: 'College',
    dateRange: 'Sep 09 → Sep 10',
    isCompleted: true,
    createdAt: '2026-09-09T14:00:00.000Z',
    completedAt: '2026-09-10T15:30:00.000Z'
  },
  {
    id: 'task-c8',
    title: 'Morning Hydration & Stretch',
    priority: 'Low',
    category: 'Personal',
    dateRange: 'Sep 11 → Sep 11',
    isCompleted: true,
    createdAt: '2026-09-11T06:30:00.000Z',
    completedAt: '2026-09-11T07:15:00.000Z'
  },
  {
    id: 'task-c9',
    title: 'Algorithm Complexity Notes',
    priority: 'Medium',
    category: 'College',
    dateRange: 'Sep 07 → Sep 09',
    isCompleted: true,
    createdAt: '2026-09-07T16:00:00.000Z',
    completedAt: '2026-09-09T18:00:00.000Z'
  },
  {
    id: 'task-c10',
    title: 'Write initial project specs',
    priority: 'High',
    category: 'Projects',
    dateRange: 'Sep 06 → Sep 07',
    isCompleted: true,
    createdAt: '2026-09-06T10:30:00.000Z',
    completedAt: '2026-09-07T12:00:00.000Z'
  },
  {
    id: 'task-c11',
    title: 'Configure Vite + TypeScript environment',
    priority: 'Medium',
    category: 'Projects',
    dateRange: 'Sep 05 → Sep 06',
    isCompleted: true,
    createdAt: '2026-09-05T14:00:00.000Z',
    completedAt: '2026-09-06T17:00:00.000Z'
  },
  {
    id: 'task-c12',
    title: 'Prepare presentation slides',
    priority: 'High',
    category: 'College',
    dateRange: 'Sep 04 → Sep 06',
    isCompleted: true,
    createdAt: '2026-09-04T12:00:00.000Z',
    completedAt: '2026-09-06T15:30:00.000Z'
  }
];

export const INSIGHT_CARDS: InsightCardData[] = [
  {
    id: 'snapshot-1',
    categoryLabel: 'DAILY SNAPSHOT',
    title: "Today's Progress",
    completedCount: 7,
    totalCount: 9,
    percentageDone: 78,
    statusNote: '3 tasks remaining before 6:00 PM'
  },
  {
    id: 'snapshot-2',
    categoryLabel: 'FOCUS VELOCITY',
    title: 'Execution Pace',
    completedCount: 4,
    totalCount: 6,
    percentageDone: 66,
    statusNote: 'Peak focus hours: 10:00 AM – 1:00 PM'
  },
  {
    id: 'snapshot-3',
    categoryLabel: 'TASK CADENCE',
    title: 'Weekly Throughput',
    completedCount: 12,
    totalCount: 16,
    percentageDone: 75,
    statusNote: '12 tasks completed this week'
  }
];
