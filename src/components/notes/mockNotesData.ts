import { Note } from '../../types/notes';

export const INITIAL_NOTES: Note[] = [
  {
    id: 'example-note-1',
    title: 'Welcome to Kaizen',
    content: 'Example note — capture quick thoughts, plans, or ideas here.',
    isPinned: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];
