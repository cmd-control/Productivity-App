import React, { useState, useMemo, useEffect } from 'react';
import { Plus, Search, X, Sparkles } from 'lucide-react';
import { Note } from '../../types/notes';
import { NoteCard } from './NoteCard';
import { NoteEditorModal } from './NoteEditorModal';
import { DeleteConfirmModal } from './DeleteConfirmModal';
import { NotesHeader } from './NotesHeader';
import { useScrolled } from '../common/useScrolled';
import './NotesScreen.css';

interface NotesScreenProps {
  notes: Note[];
  onAddNote: (noteData: { title: string; content: string }) => void;
  onUpdateNote: (id: string, noteData: { title: string; content: string }) => void;
  onDeleteNote: (id: string) => void;
  onTogglePinNote?: (id: string) => void;
  onOpenAnalytics?: () => void;
  onOpenSettings?: () => void;
  onEditorStateChange?: (isOpen: boolean) => void;
  isAddRequested?: boolean;
  onAddHandled?: () => void;
  closeModalSignal?: number;
}

export const NotesScreen: React.FC<NotesScreenProps> = ({
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onTogglePinNote,
  onOpenAnalytics,
  onOpenSettings,
  onEditorStateChange,
  isAddRequested,
  onAddHandled,
  closeModalSignal
}) => {
  const { isScrolled, handleScroll } = useScrolled(8);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterActive, setIsFilterActive] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);

  // Handle external add request from bottom nav
  useEffect(() => {
    if (closeModalSignal && closeModalSignal > 0) {
      setIsEditorOpen(false);
      setEditingNote(null);
      setDeletingNote(null);
    }
  }, [closeModalSignal]);

  useEffect(() => {
    if (isAddRequested) {
      setEditingNote(null);
      setIsEditorOpen(true);
      onAddHandled?.();
    }
  }, [isAddRequested, onAddHandled]);

  useEffect(() => {
    if (closeModalSignal && closeModalSignal > 0) {
      setIsEditorOpen(false);
      setEditingNote(null);
      setDeletingNote(null);
    }
  }, [closeModalSignal]);

  useEffect(() => {
    onEditorStateChange?.(isEditorOpen);
    return () => {
      onEditorStateChange?.(false);
    };
  }, [isEditorOpen, onEditorStateChange]);

  // Filtered and sorted notes (pinned first, then chronological)
  const filteredNotes = useMemo(() => {
    let result = notes;
    if (isFilterActive) {
      // When filter button is clicked, filter only pinned notes
      result = result.filter((n) => n.isPinned);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (note) =>
          note.title.toLowerCase().includes(q) ||
          note.content.toLowerCase().includes(q)
      );
    }
    // Sort pinned notes to the top
    return [...result].sort((a, b) => {
      if (Boolean(a.isPinned) === Boolean(b.isPinned)) return 0;
      return a.isPinned ? -1 : 1;
    });
  }, [notes, searchQuery, isFilterActive]);

  const handleOpenCreate = () => {
    setEditingNote(null);
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (note: Note) => {
    setEditingNote(note);
    setIsEditorOpen(true);
  };

  const handleSaveNote = (noteData: { title: string; content: string }) => {
    if (editingNote) {
      onUpdateNote(editingNote.id, noteData);
    } else {
      onAddNote(noteData);
    }
    setIsEditorOpen(false);
    setEditingNote(null);
  };

  const handleConfirmDelete = () => {
    if (deletingNote) {
      onDeleteNote(deletingNote.id);
      setDeletingNote(null);
    }
  };

  return (
    <div className="notes-screen-container">
      {/* Scrollable Body Content */}
      <div className="notes-scroll-content" onScroll={handleScroll}>
        {/* Sticky Floating Frosted Glass Header */}
        <NotesHeader
          isScrolled={isScrolled}
          onToggleSearch={() => setIsFilterActive((prev) => !prev)}
          isSearchActive={isFilterActive}
          onOpenAnalytics={onOpenAnalytics}
          onOpenSettings={onOpenSettings}
        />

        {/* Search Bar & Glassy Add Note Button */}
        <div className="notes-search-section">
          <div className="notes-controls-row">
            <div className="notes-search-wrapper">
              <Search size={15} className="notes-search-icon" />
              <input
                type="text"
                placeholder="Search notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="notes-search-input"
                aria-label="Search notes"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="notes-search-clear-btn"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <button
              type="button"
              className="notes-add-glass-btn"
              onClick={handleOpenCreate}
              aria-label="Add Note"
            >
              Add Note
            </button>
          </div>
        </div>

        {/* Notes Cards List */}
        <div className="notes-card-list">
          {filteredNotes.length > 0 ? (
            <div className="notes-grid">
              {filteredNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onEdit={handleOpenEdit}
                  onDelete={setDeletingNote}
                  onTogglePin={(n) => onTogglePinNote?.(n.id)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-notes-placeholder">
              {searchQuery.trim() ? (
                <>
                  <Search size={28} className="empty-notes-icon" />
                  <p className="empty-notes-title">No matching notes</p>
                  <p className="empty-notes-subtitle">
                    No notes found matching "{searchQuery}". Try a different keyword or clear search.
                  </p>
                  <button
                    type="button"
                    className="empty-notes-clear-btn"
                    onClick={() => setSearchQuery('')}
                  >
                    Clear Search
                  </button>
                </>
              ) : isFilterActive ? (
                <>
                  <Sparkles size={28} className="empty-notes-icon" />
                  <p className="empty-notes-title">No pinned notes</p>
                  <p className="empty-notes-subtitle">
                    Pin your favorite or essential notes to access them quickly with the filter button.
                  </p>
                  <button
                    type="button"
                    className="empty-notes-clear-btn"
                    onClick={() => setIsFilterActive(false)}
                  >
                    Show All Notes
                  </button>
                </>
              ) : (
                <>
                  <Sparkles size={28} className="empty-notes-icon" />
                  <p className="empty-notes-title">No notes saved yet</p>
                  <p className="empty-notes-subtitle">
                    Capture thoughts, reference guides, checklists, and ideas freely.
                  </p>
                  <button
                    type="button"
                    className="empty-notes-action-btn"
                    onClick={handleOpenCreate}
                  >
                    <Plus size={16} strokeWidth={2.5} />
                    <span>Create First Note</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Note Editor Modal */}
      <NoteEditorModal
        isOpen={isEditorOpen}
        initialNote={editingNote}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingNote(null);
        }}
        onSave={handleSaveNote}
      />

      {/* 5. Delete Confirmation Dialog */}
      <DeleteConfirmModal
        isOpen={Boolean(deletingNote)}
        noteTitle={deletingNote?.title || ''}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingNote(null)}
      />
    </div>
  );
};
