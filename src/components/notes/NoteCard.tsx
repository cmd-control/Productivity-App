import React, { useState, useRef, useEffect } from 'react';
import { MoreVertical, Pin, PinOff, Trash2, Clock, Edit3, FileText } from 'lucide-react';
import { Note } from '../../types/notes';
import './NoteCard.css';

interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
  onTogglePin: (note: Note) => void;
}

export const NoteCard: React.FC<NoteCardProps> = ({ 
  note, 
  onEdit, 
  onDelete, 
  onTogglePin 
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  const formatLastUpdated = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const isToday = date.toDateString() === now.toDateString();

      if (isToday) {
        return `Today, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
      }

      return `${date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      })}`;
    } catch {
      return 'Recently';
    }
  };

  return (
    <div
      className={`note-tile-card ${note.isPinned ? 'is-pinned' : ''} ${isMenuOpen ? 'menu-open' : ''}`}
      onClick={() => onEdit(note)}
    >
      {/* Top Header Row: Badge & 3-Dot Actions */}
      <div className="note-tile-header">
        {note.isPinned ? (
          <span className="note-tile-badge pinned" title="Pinned note">
            <Pin size={10} className="pin-tag-icon" />
            <span>Pinned</span>
          </span>
        ) : (
          <span className="note-tile-badge">
            <FileText size={10} />
            <span>Note</span>
          </span>
        )}

        {/* 3-Dots Action Menu */}
        <div className="note-menu-wrapper" ref={menuRef} onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className={`note-tile-menu-btn ${isMenuOpen ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setIsMenuOpen((prev) => !prev);
            }}
            aria-label="Note options menu"
            title="Options"
          >
            <MoreVertical size={15} />
          </button>

          {isMenuOpen && (
            <>
              {/* Dismiss backdrop */}
              <div
                className="note-menu-backdrop"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(false);
                }}
              />
              <div
                className="note-card-dropdown-menu"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="note-menu-item"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onEdit(note);
                  }}
                >
                  <Edit3 size={14} className="menu-item-icon" />
                  <span>Edit Note</span>
                </button>

                <button
                  type="button"
                  className="note-menu-item"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onTogglePin(note);
                  }}
                >
                  {note.isPinned ? (
                    <>
                      <PinOff size={14} className="menu-item-icon" />
                      <span>Unpin Note</span>
                    </>
                  ) : (
                    <>
                      <Pin size={14} className="menu-item-icon" />
                      <span>Pin Note</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className="note-menu-item delete-item"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onDelete(note);
                  }}
                >
                  <Trash2 size={14} className="menu-item-icon" />
                  <span>Delete Note</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Core Body: Note Title & Snippet */}
      <div className="note-tile-body">
        <h3 className="note-tile-title" title={note.title}>
          {note.title}
        </h3>
        {note.content && (
          <p className="note-tile-preview">{note.content}</p>
        )}
      </div>

      {/* Bottom Footer: Updated Date & Pin Status */}
      <div className="note-tile-footer">
        <div className="note-tile-time">
          <Clock size={11} className="clock-icon" />
          <span>{formatLastUpdated(note.updatedAt)}</span>
        </div>

        <button
          type="button"
          className={`note-tile-pin-btn ${note.isPinned ? 'pinned' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin(note);
          }}
          aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
          title={note.isPinned ? 'Unpin note' : 'Pin note'}
        >
          <Pin size={12} className="footer-pin-icon" />
        </button>
      </div>
    </div>
  );
};

