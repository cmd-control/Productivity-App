import React, { useState, useEffect } from 'react';
import { X, Plus, Flame, Tag, Calendar, FileText, Check, AlertCircle, Edit3, Trash2 } from 'lucide-react';
import { Habit, HabitFrequencyType, DayOfWeek } from '../../types/habits';
import './AddHabitModal.css';

interface AddHabitModalProps {
  isOpen: boolean;
  initialHabit?: Habit | null;
  onClose: () => void;
  onAddHabit?: (newHabit: Omit<Habit, 'id' | 'createdAt' | 'streak' | 'bestStreak' | 'completedToday' | 'todayStatus'>) => void;
  onUpdateHabit?: (updatedHabit: Habit) => void;
  onDeleteHabit?: (habitId: string) => void;
}

const INITIAL_CATEGORIES = ['Mindfulness', 'Reading', 'Engineering', 'Fitness', 'Music', 'Focus', 'Personal'];
const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const AddHabitModal: React.FC<AddHabitModalProps> = ({
  isOpen,
  initialHabit,
  onClose,
  onAddHabit,
  onUpdateHabit,
  onDeleteHabit
}) => {
  const isEditMode = Boolean(initialHabit);
  const todayIso = new Date().toISOString().split('T')[0];

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categories, setCategories] = useState<string[]>(INITIAL_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('Mindfulness');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  
  // Frequency state
  const [frequencyType, setFrequencyType] = useState<HabitFrequencyType>('daily');
  const [selectedDays, setSelectedDays] = useState<DayOfWeek[]>(['Mon', 'Wed', 'Fri']);
  
  // Start Date
  const [startDate, setStartDate] = useState(todayIso);

  // Validation error state
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [nameError, setNameError] = useState('');
  const [daysError, setDaysError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (initialHabit) {
        setName(initialHabit.name || '');
        setDescription(initialHabit.description || '');
        
        if (initialHabit.category) {
          if (!INITIAL_CATEGORIES.includes(initialHabit.category)) {
            setCategories((prev) => 
              prev.includes(initialHabit.category) ? prev : [...prev, initialHabit.category]
            );
          }
          setSelectedCategory(initialHabit.category);
        } else {
          setSelectedCategory('Mindfulness');
        }

        setFrequencyType(initialHabit.frequency.type || 'daily');
        if (initialHabit.frequency.type === 'specific_days' && initialHabit.frequency.days) {
          setSelectedDays(initialHabit.frequency.days);
        } else {
          setSelectedDays(['Mon', 'Wed', 'Fri']);
        }

        setStartDate(initialHabit.startDate || todayIso);
        setIsCreatingCategory(false);
        setNewCategoryName('');
      } else {
        // Reset defaults
        setName('');
        setDescription('');
        setCategories(INITIAL_CATEGORIES);
        setSelectedCategory('Mindfulness');
        setIsCreatingCategory(false);
        setNewCategoryName('');
        setFrequencyType('daily');
        setSelectedDays(['Mon', 'Wed', 'Fri']);
        setStartDate(todayIso);
      }
      setHasSubmitted(false);
      setNameError('');
      setDaysError('');
    }
  }, [isOpen, initialHabit, todayIso]);

  if (!isOpen) return null;

  const toggleDay = (day: DayOfWeek) => {
    if (selectedDays.includes(day)) {
      if (selectedDays.length === 1) {
        setDaysError('Please select at least one day.');
        return;
      }
      setSelectedDays(selectedDays.filter((d) => d !== day));
      setDaysError('');
    } else {
      setSelectedDays([...selectedDays, day]);
      setDaysError('');
    }
  };

  const handleAddNewCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    if (!categories.includes(trimmed)) {
      setCategories((prev) => [...prev, trimmed]);
    }
    setSelectedCategory(trimmed);
    setNewCategoryName('');
    setIsCreatingCategory(false);
  };

  const validateForm = () => {
    let isValid = true;
    if (!name.trim()) {
      setNameError('Habit name is required');
      isValid = false;
    } else {
      setNameError('');
    }

    if (frequencyType === 'specific_days' && selectedDays.length === 0) {
      setDaysError('Select at least one day');
      isValid = false;
    } else {
      setDaysError('');
    }

    return isValid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);

    if (!validateForm()) return;

    let frequency;
    if (frequencyType === 'daily') {
      frequency = { type: 'daily' as const };
    } else if (frequencyType === 'specific_days') {
      frequency = { type: 'specific_days' as const, days: selectedDays };
    } else {
      frequency = { type: 'weekly' as const };
    }

    if (isEditMode && initialHabit && onUpdateHabit) {
      onUpdateHabit({
        ...initialHabit,
        name: name.trim(),
        description: description.trim() || undefined,
        category: selectedCategory,
        frequency,
        startDate: startDate || todayIso
      });
    } else if (onAddHabit) {
      onAddHabit({
        name: name.trim(),
        description: description.trim() || undefined,
        category: selectedCategory,
        frequency,
        startDate: startDate || todayIso,
        completedDates: []
      });
    }

    onClose();
  };

  const handleDelete = () => {
    if (initialHabit && onDeleteHabit) {
      onDeleteHabit(initialHabit.id);
      onClose();
    }
  };

  return (
    <div className="habit-modal-overlay" onClick={onClose}>
      <div className="habit-modal-bottom-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="habit-modal-handle-bar" />

        {/* Header */}
        <div className="habit-modal-header">
          <div className="habit-modal-title-group">
            <div className="habit-modal-title-icon-badge">
              {isEditMode ? (
                <Edit3 size={18} className="flame-header-icon" />
              ) : (
                <Flame size={18} className="flame-header-icon" />
              )}
            </div>
            <div>
              <h2 className="habit-modal-heading">{isEditMode ? 'Edit Habit' : 'New Habit'}</h2>
              <p className="habit-modal-subheading">
                {isEditMode ? 'Update habit details & cadence' : 'Build daily consistency & rhythm'}
              </p>
            </div>
          </div>
          <div className="habit-modal-header-actions-group">
            {isEditMode && onDeleteHabit && initialHabit && (
              <button
                type="button"
                className="habit-modal-delete-btn"
                onClick={handleDelete}
                aria-label="Delete habit"
                title="Delete habit"
              >
                <Trash2 size={16} />
              </button>
            )}
            <button className="habit-modal-close-btn" onClick={onClose} aria-label="Close modal">
              <X size={18} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="habit-modal-form" noValidate>
          {/* 1. Habit Name */}
          <div className="habit-form-section">
            <div className="habit-section-label-row">
              <label className="habit-field-label" htmlFor="habit-name-input">
                Habit Name <span className="required-star">*</span>
              </label>
              {hasSubmitted && nameError && (
                <span className="habit-validation-error">
                  <AlertCircle size={12} />
                  <span>{nameError}</span>
                </span>
              )}
            </div>
            <input
              id="habit-name-input"
              type="text"
              placeholder="e.g. Morning Meditation & Breathwork"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError('');
              }}
              onBlur={() => {
                if (!name.trim() && hasSubmitted) setNameError('Habit name is required');
              }}
              className={`habit-form-input ${nameError ? 'input-error' : ''}`}
            />

            {/* 2. Description (Optional) */}
            <div className="habit-desc-container">
              <label className="habit-field-sublabel" htmlFor="habit-desc-input">
                <FileText size={12} className="desc-icon" />
                <span>Description (Optional)</span>
              </label>
              <textarea
                id="habit-desc-input"
                rows={2}
                placeholder="Add brief details, cues, or routine trigger..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="habit-form-textarea"
              />
            </div>
          </div>

          {/* 3. Category with + Create Category */}
          <div className="habit-form-section">
            <div className="habit-section-label-row">
              <label className="habit-field-label">
                <Tag size={13} className="label-icon" />
                <span>Category</span>
              </label>
              {!isCreatingCategory ? (
                <button
                  type="button"
                  className="add-custom-link"
                  onClick={() => setIsCreatingCategory(true)}
                >
                  + Create Category
                </button>
              ) : (
                <button
                  type="button"
                  className="cancel-custom-link"
                  onClick={() => {
                    setIsCreatingCategory(false);
                    setNewCategoryName('');
                  }}
                >
                  Cancel
                </button>
              )}
            </div>

            {isCreatingCategory && (
              <div className="create-category-row">
                <input
                  type="text"
                  placeholder="Enter new category name..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="habit-form-input create-cat-input"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddNewCategory(e);
                    }
                  }}
                />
                <button
                  type="button"
                  className="save-cat-btn"
                  onClick={handleAddNewCategory}
                  disabled={!newCategoryName.trim()}
                >
                  Add
                </button>
              </div>
            )}

            <div className="habit-category-scroll">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`habit-category-pill ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {selectedCategory === cat && <Check size={12} className="pill-check" />}
                  <span>{cat}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 4. Frequency (Daily, Specific Days, Weekly) */}
          <div className="habit-form-section">
            <div className="habit-section-label-row">
              <label className="habit-field-label">
                <Calendar size={13} className="label-icon" />
                <span>Frequency</span>
              </label>
              {frequencyType === 'specific_days' && daysError && (
                <span className="habit-validation-error">
                  <AlertCircle size={12} />
                  <span>{daysError}</span>
                </span>
              )}
            </div>
            
            <div className="frequency-segmented-grid">
              <button
                type="button"
                className={`frequency-btn ${frequencyType === 'daily' ? 'active' : ''}`}
                onClick={() => {
                  setFrequencyType('daily');
                  setDaysError('');
                }}
              >
                Daily
              </button>
              <button
                type="button"
                className={`frequency-btn ${frequencyType === 'specific_days' ? 'active' : ''}`}
                onClick={() => setFrequencyType('specific_days')}
              >
                Specific Days
              </button>
              <button
                type="button"
                className={`frequency-btn ${frequencyType === 'weekly' ? 'active' : ''}`}
                onClick={() => {
                  setFrequencyType('weekly');
                  setDaysError('');
                }}
              >
                Weekly
              </button>
            </div>

            {/* Specific Days Picker */}
            {frequencyType === 'specific_days' && (
              <div className="days-picker-container">
                <span className="picker-sublabel">Select active days (at least one):</span>
                <div className="days-pill-row">
                  {DAYS_OF_WEEK.map((day) => {
                    const isSelected = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        className={`day-toggle-pill ${isSelected ? 'active' : ''}`}
                        onClick={() => toggleDay(day)}
                        aria-pressed={isSelected}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 5. Start Date (Date only, defaults to today) */}
          <div className="habit-form-section">
            <label className="habit-field-label" htmlFor="habit-start-date">
              <Calendar size={13} className="label-icon" />
              <span>Start Date</span>
            </label>
            <div className="start-date-picker-wrapper">
              <input
                id="habit-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="habit-form-input start-date-input"
              />
            </div>
          </div>

          {/* Action Buttons / Create Habit */}
          <div className="habit-modal-actions-row">
            <button
              type="button"
              className="habit-cancel-btn"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="habit-create-btn"
            >
              {isEditMode ? (
                <>
                  <Check size={18} strokeWidth={2.5} />
                  <span>Save Changes</span>
                </>
              ) : (
                <>
                  <Plus size={18} strokeWidth={2.5} />
                  <span>Create Habit</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
