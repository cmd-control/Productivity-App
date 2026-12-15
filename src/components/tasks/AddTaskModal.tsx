import React, { useState, useEffect } from 'react';
import { X, Plus, Sparkles, Calendar, Tag, AlertCircle, FileText, Check, Edit3, Trash2 } from 'lucide-react';
import { PriorityLevel, Task } from '../../types/tasks';
import {
  getLocalDateString,
  addDays,
  getWeekStart,
  getWeekEnd,
  formatDateRange,
  getDueDateStatus
} from '../../utils/taskDates';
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

interface DatePresetOption {
  label: string;
  getDates: (today: string) => { startDate: string; dueDate: string | null };
}

const DATE_PRESET_OPTIONS: DatePresetOption[] = [
  {
    label: 'Today',
    getDates: (today) => ({ startDate: today, dueDate: today })
  },
  {
    label: 'Tomorrow',
    getDates: (today) => ({ startDate: today, dueDate: addDays(today, 1) })
  },
  {
    label: 'This Week',
    getDates: (today) => ({ startDate: today, dueDate: getWeekEnd(today) })
  },
  {
    label: 'Next Week',
    getDates: (today) => {
      const nextMonday = addDays(getWeekStart(today), 7);
      const nextSunday = addDays(getWeekEnd(today), 7);
      return { startDate: nextMonday, dueDate: nextSunday };
    }
  }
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

  // Dynamic Date States
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [selectedPresetLabel, setSelectedPresetLabel] = useState<string | null>('Today');
  const [isCustomDate, setIsCustomDate] = useState(false);
  const [dateError, setDateError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const today = getLocalDateString();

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

        // Initialize dates directly from initialTask
        const taskStartDate = initialTask.startDate || today;
        const taskDueDate = initialTask.dueDate !== undefined ? initialTask.dueDate : today;

        setStartDate(taskStartDate);
        setDueDate(taskDueDate);

        // Check if initialTask matches any preset relative to today
        const matchedPreset = DATE_PRESET_OPTIONS.find((preset) => {
          const pDates = preset.getDates(today);
          return pDates.startDate === taskStartDate && pDates.dueDate === taskDueDate;
        });

        if (matchedPreset) {
          setSelectedPresetLabel(matchedPreset.label);
          setIsCustomDate(false);
        } else {
          setSelectedPresetLabel(null);
          setIsCustomDate(true);
        }

        setIsAddingCustomCategory(false);
        setCustomCategory('');
        setDateError('');
      } else {
        // Reset to clean defaults
        setTitle('');
        setDescription('');
        setCategories(DEFAULT_CATEGORIES);
        setSelectedCategory('Projects');
        setCustomCategory('');
        setIsAddingCustomCategory(false);
        setPriority('High');

        // Initialize default dates to "Today" preset
        const defaultPreset = DATE_PRESET_OPTIONS[0];
        const defaultDates = defaultPreset.getDates(today);
        setStartDate(defaultDates.startDate);
        setDueDate(defaultDates.dueDate);
        setSelectedPresetLabel(defaultPreset.label);
        setIsCustomDate(false);
        setDateError('');
      }
    }
  }, [isOpen, initialTask]);

  if (!isOpen) return null;

  const handleSelectPreset = (preset: DatePresetOption) => {
    const today = getLocalDateString();
    const dates = preset.getDates(today);
    setStartDate(dates.startDate);
    setDueDate(dates.dueDate);
    setSelectedPresetLabel(preset.label);
    setIsCustomDate(false);
    setDateError('');
  };

  const handleSelectCustom = () => {
    setIsCustomDate(true);
    setSelectedPresetLabel(null);
    setDateError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const trimmedStartDate = startDate.trim();
    if (!trimmedStartDate) {
      setDateError('Start date is required.');
      return;
    }

    const trimmedDueDate = dueDate && dueDate.trim() ? dueDate.trim() : null;

    if (trimmedDueDate && trimmedDueDate < trimmedStartDate) {
      setDateError('Due date cannot be earlier than start date.');
      return;
    }

    setDateError('');

    const finalCategory = isAddingCustomCategory && customCategory.trim()
      ? customCategory.trim()
      : selectedCategory;

    const finalDateRange = formatDateRange(trimmedStartDate, trimmedDueDate);
    const finalDueDateStatus = getDueDateStatus(trimmedDueDate);

    if (isEditMode && initialTask && onUpdateTask) {
      onUpdateTask({
        ...initialTask,
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        category: finalCategory,
        startDate: trimmedStartDate,
        dueDate: trimmedDueDate,
        dateRange: finalDateRange,
        dueDateStatus: finalDueDateStatus
      });
    } else if (onAddTask) {
      onAddTask({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        category: finalCategory,
        startDate: trimmedStartDate,
        dueDate: trimmedDueDate,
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
                {startDate ? formatDateRange(startDate, dueDate) : 'Schedule'}
              </span>
            </div>

            {/* Quick date preset pills */}
            <div className="date-preset-grid">
              {DATE_PRESET_OPTIONS.map((preset) => {
                const isSelected = !isCustomDate && selectedPresetLabel === preset.label;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    className={`date-preset-btn ${isSelected ? 'active' : ''}`}
                    onClick={() => handleSelectPreset(preset)}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <button
                type="button"
                className={`date-preset-btn ${isCustomDate ? 'active' : ''}`}
                onClick={handleSelectCustom}
              >
                Custom Range
              </button>
            </div>

            {/* Custom Range Date Pickers when active */}
            {isCustomDate && (
              <div className="custom-date-row" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div>
                    <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                      Start Date <span style={{ color: 'var(--primary)' }}>*</span>
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setDateError('');
                      }}
                      className="form-input custom-date-input"
                      required
                    />
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <label style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        Due Date
                      </label>
                      {dueDate !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setDueDate(null);
                            setDateError('');
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--primary)',
                            fontSize: '10px',
                            cursor: 'pointer',
                            padding: 0
                          }}
                        >
                          No deadline
                        </button>
                      )}
                    </div>
                    <input
                      type="date"
                      value={dueDate ?? ''}
                      min={startDate || undefined}
                      onChange={(e) => {
                        setDueDate(e.target.value || null);
                        setDateError('');
                      }}
                      className="form-input custom-date-input"
                    />
                  </div>
                </div>

                {/* Clear checkbox indicator for no deadline */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={dueDate === null}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setDueDate(null);
                        } else {
                          setDueDate(startDate || getLocalDateString());
                        }
                        setDateError('');
                      }}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <span>No deadline (open-ended task)</span>
                  </label>
                </div>

                {dateError && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--error)', fontSize: '11px', marginTop: '2px' }}>
                    <AlertCircle size={12} />
                    <span>{dateError}</span>
                  </div>
                )}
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
