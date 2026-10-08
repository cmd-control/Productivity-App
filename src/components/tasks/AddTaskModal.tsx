import React, { useState, useEffect } from 'react';
import { X, Plus, Sparkles, Calendar, Tag, AlertCircle, FileText, Check, Edit3, Trash2 } from 'lucide-react';
import { PriorityLevel, Task } from '../../types/tasks';
import './AddTaskModal.css';

interface AddTaskModalProps {
  isOpen: boolean;
  initialTask?: Task | null;
  onClose: () => void;
  onAddTask?: (newTask: Omit<Task, 'id' | 'createdAt'>) => void;
  onUpdateTask?: (updatedTask: Task) => void;
  onDeleteTask?: (taskId: string) => void;
}

const DEFAULT_CATEGORIES = ['Projects', 'College', 'Personal', 'Work', 'Fitness'];
const PRIORITIES: { level: PriorityLevel; label: string }[] = [
  { level: 'Low', label: 'Low' },
  { level: 'Medium', label: 'Medium' },
  { level: 'High', label: 'High' }
];

const DATE_PRESETS = [
  { label: 'Today', range: 'Today', status: { type: 'due-today' as const, label: 'Due Today', sublabel: 'Focus' } },
  { label: 'Tomorrow', range: 'Tomorrow', status: { type: 'due-tomorrow' as const, label: 'Due Tomorrow', sublabel: 'Upcoming' } },
  { label: 'This Week', range: 'Sep 15 → Sep 18', status: { type: 'upcoming' as const, label: 'Due in 3 days', sublabel: 'Sep 18' } },
  { label: 'Next Week', range: 'Sep 21 → Sep 25', status: { type: 'upcoming' as const, label: 'Due Next Week', sublabel: 'Sep 25' } }
];

export const AddTaskModal: React.FC<AddTaskModalProps> = ({
  isOpen,
  initialTask,
  onClose,
  onAddTask,
  onUpdateTask,
  onDeleteTask
}) => {
  const isEditMode = Boolean(initialTask);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('Projects');
  const [customCategory, setCustomCategory] = useState('');
  const [isAddingCustomCategory, setIsAddingCustomCategory] = useState(false);
  const [priority, setPriority] = useState<PriorityLevel>('High');
  const [selectedDatePreset, setSelectedDatePreset] = useState(DATE_PRESETS[0]);
  const [customDateRange, setCustomDateRange] = useState('');
  const [isCustomDate, setIsCustomDate] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (initialTask) {
        setTitle(initialTask.title || '');
        setDescription(initialTask.description || '');
        setPriority(initialTask.priority || 'High');

        // Check category
        if (initialTask.category) {
          if (!DEFAULT_CATEGORIES.includes(initialTask.category)) {
            setCategories((prev) => 
              prev.includes(initialTask.category) ? prev : [...prev, initialTask.category]
            );
          }
          setSelectedCategory(initialTask.category);
        } else {
          setSelectedCategory('Projects');
        }

        // Check date preset vs custom
        const matchedPreset = DATE_PRESETS.find((p) => p.range.toLowerCase() === initialTask.dateRange?.toLowerCase());
        if (matchedPreset) {
          setSelectedDatePreset(matchedPreset);
          setIsCustomDate(false);
          setCustomDateRange('');
        } else if (initialTask.dateRange) {
          setIsCustomDate(true);
          setCustomDateRange(initialTask.dateRange);
        } else {
          setSelectedDatePreset(DATE_PRESETS[0]);
          setIsCustomDate(false);
          setCustomDateRange('');
        }

        setIsAddingCustomCategory(false);
        setCustomCategory('');
      } else {
        // Reset to clean defaults
        setTitle('');
        setDescription('');
        setCategories(DEFAULT_CATEGORIES);
        setSelectedCategory('Projects');
        setCustomCategory('');
        setIsAddingCustomCategory(false);
        setPriority('High');
        setSelectedDatePreset(DATE_PRESETS[0]);
        setCustomDateRange('');
        setIsCustomDate(false);
      }
    }
  }, [isOpen, initialTask]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const finalCategory = isAddingCustomCategory && customCategory.trim()
      ? customCategory.trim()
      : selectedCategory;

    const finalDateRange = isCustomDate && customDateRange.trim()
      ? customDateRange.trim()
      : selectedDatePreset.range;

    const finalDueDateStatus = isCustomDate
      ? {
          type: 'upcoming' as const,
          label: 'Scheduled',
          sublabel: finalDateRange
        }
      : selectedDatePreset.status;

    if (isEditMode && initialTask && onUpdateTask) {
      onUpdateTask({
        ...initialTask,
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        category: finalCategory,
        dateRange: finalDateRange,
        dueDateStatus: finalDueDateStatus
      });
    } else if (onAddTask) {
      onAddTask({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        category: finalCategory,
        dateRange: finalDateRange,
        isCompleted: false,
        dueDateStatus: finalDueDateStatus
      });
    }

    onClose();
  };

  const handleDelete = () => {
    if (initialTask && onDeleteTask) {
      onDeleteTask(initialTask.id);
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-bottom-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle-bar" />

        {/* Modal Header */}
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-title-icon-badge">
              {isEditMode ? <Edit3 size={16} /> : <Sparkles size={16} />}
            </div>
            <div>
              <h2 className="modal-heading">{isEditMode ? 'Edit Task' : 'New Task'}</h2>
              <p className="modal-subheading">
                {isEditMode ? 'Update task details & schedule' : 'Personal single-user focus'}
              </p>
            </div>
          </div>
          <div className="modal-header-actions-group">
            {isEditMode && onDeleteTask && initialTask && (
              <button
                type="button"
                className="modal-delete-btn"
                onClick={handleDelete}
                aria-label="Delete task"
                title="Delete task"
              >
                <Trash2 size={16} />
              </button>
            )}
            <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
              <X size={18} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {/* 1. Task Name & Small Description Box */}
          <div className="form-section">
            <label className="field-label" htmlFor="task-name-input">
              Task Name <span className="required-star">*</span>
            </label>
            <input
              id="task-name-input"
              type="text"
              placeholder="What needs to be accomplished?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="form-input"
              required
            />

            <div className="description-container">
              <label className="field-sublabel" htmlFor="task-desc-input">
                <FileText size={12} className="desc-icon" />
                <span>Description (Optional)</span>
              </label>
              <textarea
                id="task-desc-input"
                rows={2}
                placeholder="Add brief details, context, or sub-points..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="form-textarea"
              />
            </div>
          </div>

          {/* 2. Category by User */}
          <div className="form-section">
            <div className="section-label-row">
              <label className="field-label">
                <Tag size={13} className="label-icon" />
                <span>Category</span>
              </label>
              {!isAddingCustomCategory ? (
                <button
                  type="button"
                  className="add-custom-link"
                  onClick={() => setIsAddingCustomCategory(true)}
                >
                  + Custom Category
                </button>
              ) : (
                <button
                  type="button"
                  className="cancel-custom-link"
                  onClick={() => {
                    setIsAddingCustomCategory(false);
                    setCustomCategory('');
                  }}
                >
                  Use Presets
                </button>
              )}
            </div>

            {!isAddingCustomCategory ? (
              <div className="category-pill-scroll">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {selectedCategory === cat && <Check size={12} className="pill-check" />}
                    <span>{cat}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="custom-category-input-row">
                <input
                  type="text"
                  placeholder="Enter custom category name (e.g. Research, Studio)"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="form-input custom-cat-input"
                />
              </div>
            )}
          </div>

          {/* 3. Priority (Low, Med, High) */}
          <div className="form-section">
            <label className="field-label">
              <AlertCircle size={13} className="label-icon" />
              <span>Priority Level</span>
            </label>
            <div className="priority-segmented-grid">
              {PRIORITIES.map(({ level, label }) => (
                <button
                  key={level}
                  type="button"
                  className={`priority-btn priority-${level.toLowerCase()} ${priority === level ? 'active' : ''}`}
                  onClick={() => setPriority(level)}
                >
                  <span className={`priority-indicator-dot dot-${level.toLowerCase()}`} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 4. Schedule Date Inside a Dedicated Enclosed Box */}
          <div className="schedule-date-box">
            <div className="schedule-box-header">
              <div className="schedule-box-title-group">
                <Calendar size={15} className="schedule-calendar-icon" />
                <span className="schedule-box-title">Schedule & Due Date</span>
              </div>
              <span className="schedule-active-badge">
                {isCustomDate ? customDateRange || 'Custom' : selectedDatePreset.range}
              </span>
            </div>

            {/* Quick date preset pills */}
            <div className="date-preset-grid">
              {DATE_PRESETS.map((preset) => {
                const isSelected = !isCustomDate && selectedDatePreset.label === preset.label;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    className={`date-preset-btn ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setIsCustomDate(false);
                      setSelectedDatePreset(preset);
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <button
                type="button"
                className={`date-preset-btn ${isCustomDate ? 'active' : ''}`}
                onClick={() => setIsCustomDate(true)}
              >
                Custom Range
              </button>
            </div>

            {/* Custom Range Input Field when active */}
            {isCustomDate && (
              <div className="custom-date-row">
                <input
                  type="text"
                  placeholder="e.g. Sep 18 → Sep 22 or Tomorrow 5:00 PM"
                  value={customDateRange}
                  onChange={(e) => setCustomDateRange(e.target.value)}
                  className="form-input custom-date-input"
                />
              </div>
            )}
          </div>

          {/* Submit / Action Buttons */}
          <div className="modal-actions-row">
            <button
              type="button"
              className="cancel-action-btn"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="create-task-btn"
              disabled={!title.trim()}
            >
              {isEditMode ? (
                <>
                  <Check size={18} strokeWidth={2.5} />
                  <span>Save Changes</span>
                </>
              ) : (
                <>
                  <Plus size={18} strokeWidth={2.5} />
                  <span>Create Task</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
