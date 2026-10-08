import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import './DeleteConfirmModal.css';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  noteTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  noteTitle,
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;

  return (
    <div className="delete-modal-overlay" onClick={onCancel}>
      <div className="delete-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="delete-modal-header">
          <div className="delete-icon-badge">
            <AlertTriangle size={18} className="delete-warning-icon" />
          </div>
          <button className="delete-close-btn" onClick={onCancel} aria-label="Close dialog">
            <X size={16} />
          </button>
        </div>

        <div className="delete-modal-content">
          <h3 className="delete-modal-title">Delete Note</h3>
          <p className="delete-modal-description">
            Are you sure you want to delete <strong className="delete-highlight-title">"{noteTitle}"</strong>? This action cannot be undone.
          </p>
        </div>

        <div className="delete-modal-actions">
          <button type="button" className="delete-cancel-btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="delete-confirm-btn" onClick={onConfirm}>
            <Trash2 size={15} />
            <span>Delete Note</span>
          </button>
        </div>
      </div>
    </div>
  );
};
