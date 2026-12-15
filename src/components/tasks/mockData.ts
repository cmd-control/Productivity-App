import { Task, InsightCardData } from '../../types/tasks';
import {
  getLocalDateString,
  addDays,
  formatDateRange,
  deriveTaskDisplayDates
} from '../../utils/taskDates';

const today = getLocalDateString();

export const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Work on SIH Project',
    priority: 'High',
    category: 'Projects',
    startDate: addDays(today, -3),
    dueDate: addDays(today, -1),
    ...deriveTaskDisplayDates(addDays(today, -3), addDays(today, -1)),
    isCompleted: false,
    createdAt: `${addDays(today, -3)}T09:00:00.000Z`
  },
  {
    id: 'task-2',
    title: 'Complete DBMS Assignment',
    priority: 'High',
    category: 'College',
    startDate: today,
    dueDate: addDays(today, 1),
    ...deriveTaskDisplayDates(today, addDays(today, 1)),
    isCompleted: false,
    createdAt: `${today}T10:00:00.000Z`
  },
  {
    id: 'task-3',
    title: 'Study DSA',
    priority: 'High',
    category: 'College',
    startDate: today,
    dueDate: addDays(today, 3),
    ...deriveTaskDisplayDates(today, addDays(today, 3)),
    isCompleted: false,
    createdAt: `${today}T11:30:00.000Z`
  },
  {
    id: 'task-4',
    title: 'Practice Flute',
    priority: 'Medium',
    category: 'Personal',
    startDate: today,
    dueDate: today,
    ...deriveTaskDisplayDates(today, today),
    isCompleted: false,
    createdAt: `${today}T14:00:00.000Z`
  },
  // Completed Tasks to populate the Completed tab (12 items)
  {
    id: 'task-c1',
    title: 'Submit OS Lab Report',
    priority: 'High',
    category: 'College',
    startDate: '2026-09-08',
    dueDate: '2026-09-10',
    dateRange: formatDateRange('2026-09-08', '2026-09-10'),
    isCompleted: true,
    createdAt: '2026-09-08T08:00:00.000Z',
    completedAt: '2026-09-10T16:45:00.000Z'
  },
  {
    id: 'task-c2',
    title: 'Design Stitch UI components',
    priority: 'High',
    category: 'Projects',
    startDate: '2026-09-09',
    dueDate: '2026-09-11',
    dateRange: formatDateRange('2026-09-09', '2026-09-11'),
    isCompleted: true,
    createdAt: '2026-09-09T09:15:00.000Z',
    completedAt: '2026-09-11T18:20:00.000Z'
  },
  {
    id: 'task-c3',
    title: 'Setup Git Repository',
    priority: 'Medium',
    category: 'Projects',
    startDate: '2026-09-07',
    dueDate: '2026-09-08',
    dateRange: formatDateRange('2026-09-07', '2026-09-08'),
    isCompleted: true,
    createdAt: '2026-09-07T11:00:00.000Z',
    completedAt: '2026-09-08T14:10:00.000Z'
  },
  {
    id: 'task-c4',
    title: 'Review Linear Algebra Notes',
    priority: 'Medium',
    category: 'College',
    startDate: '2026-09-06',
    dueDate: '2026-09-08',
    dateRange: formatDateRange('2026-09-06', '2026-09-08'),
    isCompleted: true,
    createdAt: '2026-09-06T13:00:00.000Z',
    completedAt: '2026-09-08T19:00:00.000Z'
  },
  {
    id: 'task-c5',
    title: 'Clean workspace & setup IDE',
    priority: 'Low',
    category: 'Personal',
    startDate: '2026-09-05',
    dueDate: null,
    dateRange: formatDateRange('2026-09-05', null),
    isCompleted: true,
    createdAt: '2026-09-05T10:00:00.000Z',
    completedAt: '2026-09-06T11:30:00.000Z'
  },
  {
    id: 'task-c6',
    title: 'Team Sync for SIH submission',
    priority: 'High',
    category: 'Projects',
    startDate: '2026-09-08',
    dueDate: '2026-09-09',
    dateRange: formatDateRange('2026-09-08', '2026-09-09'),
    isCompleted: true,
    createdAt: '2026-09-08T15:00:00.000Z',
    completedAt: '2026-09-09T16:00:00.000Z'
  },
  {
    id: 'task-c7',
    title: 'Review Database Schema ER diagram',
    priority: 'High',
    category: 'College',
    startDate: '2026-09-09',
    dueDate: '2026-09-10',
    dateRange: formatDateRange('2026-09-09', '2026-09-10'),
    isCompleted: true,
    createdAt: '2026-09-09T14:00:00.000Z',
    completedAt: '2026-09-10T15:30:00.000Z'
  },
  {
    id: 'task-c8',
    title: 'Morning Hydration & Stretch',
    priority: 'Low',
    category: 'Personal',
    startDate: '2026-09-11',
    dueDate: '2026-09-11',
    dateRange: formatDateRange('2026-09-11', '2026-09-11'),
    isCompleted: true,
    createdAt: '2026-09-11T06:30:00.000Z',
    completedAt: '2026-09-11T07:15:00.000Z'
  },
  {
    id: 'task-c9',
    title: 'Algorithm Complexity Notes',
    priority: 'Medium',
    category: 'College',
    startDate: '2026-09-07',
    dueDate: '2026-09-09',
    dateRange: formatDateRange('2026-09-07', '2026-09-09'),
    isCompleted: true,
    createdAt: '2026-09-07T16:00:00.000Z',
    completedAt: '2026-09-09T18:00:00.000Z'
  },
  {
    id: 'task-c10',
    title: 'Write initial project specs',
    priority: 'High',
    category: 'Projects',
    startDate: '2026-09-06',
    dueDate: '2026-09-07',
    dateRange: formatDateRange('2026-09-06', '2026-09-07'),
    isCompleted: true,
    createdAt: '2026-09-06T10:30:00.000Z',
    completedAt: '2026-09-07T12:00:00.000Z'
  },
  {
    id: 'task-c11',
    title: 'Configure Vite + TypeScript environment',
    priority: 'Medium',
    category: 'Projects',
    startDate: '2026-09-05',
    dueDate: '2026-09-06',
    dateRange: formatDateRange('2026-09-05', '2026-09-06'),
    isCompleted: true,
    createdAt: '2026-09-05T14:00:00.000Z',
    completedAt: '2026-09-06T17:00:00.000Z'
  },
  {
    id: 'task-c12',
    title: 'Prepare presentation slides',
    priority: 'High',
    category: 'College',
    startDate: '2026-09-04',
    dueDate: '2026-09-06',
    dateRange: formatDateRange('2026-09-04', '2026-09-06'),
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
