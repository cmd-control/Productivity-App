import { supabase } from '../lib/supabase';
import { Note } from '../types/notes';

interface NoteRow {
  id: string;
  user_id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

function mapRowToNote(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    isPinned: row.is_pinned,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchNotes(): Promise<Note[] | null> {
  try {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('updated_at', { ascending: false });

    if (error) {
      console.warn('[notesService] fetchNotes error:', error.message);
      return null;
    }

    return (data as NoteRow[]).map(mapRowToNote);
  } catch (err) {
    console.warn('[notesService] fetchNotes exception:', err);
    return null;
  }
}

export async function createNote(
  noteData: { title: string; content: string; isPinned?: boolean },
  userId: string
): Promise<Note | null> {
  try {
    const { data, error } = await supabase
      .from('notes')
      .insert({
        user_id: userId,
        title: noteData.title,
        content: noteData.content,
        is_pinned: Boolean(noteData.isPinned),
      })
      .select('*')
      .single();

    if (error) {
      console.warn('[notesService] createNote error:', error.message);
      return null;
    }

    return mapRowToNote(data as NoteRow);
  } catch (err) {
    console.warn('[notesService] createNote exception:', err);
    return null;
  }
}

export async function updateNote(
  id: string,
  noteData: { title: string; content: string },
  userId: string
): Promise<Note | null> {
  try {
    const { data, error } = await supabase
      .from('notes')
      .update({
        title: noteData.title,
        content: noteData.content,
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) {
      console.warn('[notesService] updateNote error:', error.message);
      return null;
    }

    return mapRowToNote(data as NoteRow);
  } catch (err) {
    console.warn('[notesService] updateNote exception:', err);
    return null;
  }
}

export async function togglePinNote(
  id: string,
  isPinned: boolean,
  userId: string
): Promise<void> {
  try {
    const { error } = await supabase
      .from('notes')
      .update({ is_pinned: isPinned })
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.warn('[notesService] togglePinNote error:', error.message);
    }
  } catch (err) {
    console.warn('[notesService] togglePinNote exception:', err);
  }
}

export async function deleteNote(id: string, userId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.warn('[notesService] deleteNote error:', error.message);
    }
  } catch (err) {
    console.warn('[notesService] deleteNote exception:', err);
  }
}
