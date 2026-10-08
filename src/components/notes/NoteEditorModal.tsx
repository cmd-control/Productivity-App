import React, { useState, useEffect } from 'react';
import { ArrowLeft, Check, AlertCircle } from 'lucide-react';
import { Note } from '../../types/notes';
import './NoteEditorModal.css';

interface NoteEditorModalProps {
  isOpen: boolean;
  initialNote?: Note | null; // null or undefined means create mode
  onClose: () => void;
  onSave: (noteData: { title: string; content: string }) => void;
}

export const NoteEditorModal: React.FC<NoteEditorModalProps> = ({
  isOpen,
  initialNote,
  onClose,
  onSave
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [titleError, setTitleError] = useState('');
  const [contentError, setContentError] = useState('');

  const isEditMode = Boolean(initialNote);

  useEffect(() => {
    if (isOpen) {
      if (initialNote) {
        setTitle(initialNote.title);
        setContent(initialNote.content);
      } else {
        setTitle('');
        setContent('');
      }
      setHasSubmitted(false);
      setTitleError('');
      setContentError('');
    }
  }, [isOpen, initialNote]);

  if (!isOpen) return null;

  const validate = () => {
    let isValid = true;
    if (!title.trim()) {
      setTitleError('Title is required');
      isValid = false;
    } else {
      setTitleError('');
    }

    if (!content.trim()) {
      setContentError('Content is required');
      isValid = false;
    } else {
      setContentError('');
    }

    return isValid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);

    if (!validate()) return;

    onSave({
      title: title.trim(),
      content: content.trim()
    });

    onClose();
  };

  return (
    <div className="note-fullview-page-container">
      {/* Top Header Bar */}
      <header className="note-fullview-top-header">
        <button
          type="button"
          className="note-fullview-back-btn"
          onClick={onClose}
          aria-label="Back to notes"
          title="Back"
        >
          <ArrowLeft size={20} />
        </button>

        <span className="note-fullview-header-title">
          {isEditMode ? 'Edit Note' : 'New Note'}
        </span>

        <button
          type="submit"
          form="note-editor-fullview-form"
          className="note-fullview-save-btn"
          aria-label="Save note"
        >
          <Check size={16} strokeWidth={2.5} />
          <span>Save</span>
        </button>
      </header>

      {/* Editor Form Body */}
      <form
        id="note-editor-fullview-form"
        onSubmit={handleSubmit}
        className="note-fullview-body-form"
        noValidate
      >
        {/* 1. Page Title Box at the top */}
        <div className="note-title-box-container">
          <div className="note-title-input-wrapper">
            <input
              id="note-title-fullview-input"
              type="text"
              placeholder="Title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError('');
              }}
              className={`note-title-box-field ${titleError ? 'has-error' : ''}`}
            />
          </div>
          {hasSubmitted && titleError && (
            <div className="note-validation-message">
              <AlertCircle size={12} />
              <span>{titleError}</span>
            </div>
          )}
        </div>

        {/* 2. Differentiation Divider Line */}
        <div className="note-differentiation-line" />

        {/* 3. Pure Content Page - No fancy outline or box, default white text */}
        <div className="note-content-freeform-container">
          <textarea
            id="note-content-fullview-textarea"
            placeholder="Start typing your note here..."
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (contentError) setContentError('');
            }}
            className={`note-content-freeform-textarea ${contentError ? 'has-error' : ''}`}
          />
          {hasSubmitted && contentError && (
            <div className="note-validation-message">
              <AlertCircle size={12} />
              <span>{contentError}</span>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
