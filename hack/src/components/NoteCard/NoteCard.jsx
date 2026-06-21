/**
 * @file NoteCard.jsx
 * @description A single categorized release note card.
 *
 * Each card represents one AI-generated change item and provides:
 *  - Visual category indicator (feature / fix / chore)
 *  - Inline editing for both title and description
 *  - Approve / Reject toggle (the "Human-in-the-Loop" control)
 *
 * @prop {Object}   note           - The note data object
 * @prop {string}   note.id        - Stable UUID
 * @prop {string}   note.category  - 'feature' | 'fix' | 'chore'
 * @prop {string}   note.title     - Editable title
 * @prop {string}   note.description - Editable description
 * @prop {boolean}  note.approved  - Human-in-the-loop approval state
 * @prop {Function} onUpdate       - (id, field, value) => void — field update handler
 * @prop {Function} onToggleApproval - (id) => void — approval toggle handler
 */

import React, { useState, useRef, useEffect } from 'react';
import './NoteCard.css';

// Category metadata used for visual styling and labeling
const CATEGORY_META = {
  feature: { emoji: '🚀', label: 'Feature', colorClass: 'card--feature' },
  fix:     { emoji: '🐛', label: 'Bug Fix', colorClass: 'card--fix' },
  chore:   { emoji: '🧹', label: 'Chore',   colorClass: 'card--chore' },
};

export default function NoteCard({ note, onUpdate, onToggleApproval }) {
  const { id, category, title, description, approved } = note;
  const meta = CATEGORY_META[category] || CATEGORY_META.chore;

  // Track which field is currently being edited (null | 'title' | 'description')
  const [editingField, setEditingField] = useState(null);
  const titleRef = useRef(null);
  const descRef = useRef(null);

  // Auto-focus the correct input when entering edit mode
  useEffect(() => {
    if (editingField === 'title' && titleRef.current) titleRef.current.focus();
    if (editingField === 'description' && descRef.current) descRef.current.focus();
  }, [editingField]);

  const handleBlur = () => setEditingField(null);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') setEditingField(null);
    // Allow Shift+Enter for newlines in description; Enter confirms in title
    if (e.key === 'Enter' && editingField === 'title') {
      e.preventDefault();
      setEditingField(null);
    }
  };

  return (
    <article
      className={`note-card ${meta.colorClass} ${!approved ? 'note-card--rejected' : ''}`}
      aria-label={`${meta.label}: ${title}`}
    >
      {/* Card Header: category badge + approve toggle */}
      <div className="note-card__header">
        <span className="note-card__category-badge">
          <span className="note-card__emoji" aria-hidden="true">{meta.emoji}</span>
          {meta.label}
        </span>

        {/* Human-in-the-Loop: Approve / Reject Toggle */}
        <button
          className={`note-card__approval-btn ${approved ? 'approved' : 'rejected'}`}
          onClick={() => onToggleApproval(id)}
          aria-pressed={approved}
          aria-label={approved ? 'Click to reject this item' : 'Click to approve this item'}
          title={approved ? 'Approved — click to reject' : 'Rejected — click to approve'}
        >
          {approved ? (
            <><span aria-hidden="true">✓</span> Approved</>
          ) : (
            <><span aria-hidden="true">✕</span> Rejected</>
          )}
        </button>
      </div>

      {/* Card Body */}
      <div className="note-card__body">
        {/* Editable Title */}
        <div
          className="note-card__title-wrapper"
          title="Click to edit title"
          onClick={() => setEditingField('title')}
        >
          {editingField === 'title' ? (
            <input
              ref={titleRef}
              type="text"
              className="note-card__title-input"
              value={title}
              onChange={(e) => onUpdate(id, 'title', e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              aria-label="Edit note title"
            />
          ) : (
            <h3 className="note-card__title">
              {title}
              <span className="note-card__edit-hint" aria-hidden="true">✎</span>
            </h3>
          )}
        </div>

        {/* Editable Description */}
        <div
          className="note-card__desc-wrapper"
          title="Click to edit description"
          onClick={() => editingField !== 'description' && setEditingField('description')}
        >
          {editingField === 'description' ? (
            <textarea
              ref={descRef}
              className="note-card__desc-input"
              value={description}
              onChange={(e) => onUpdate(id, 'description', e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              aria-label="Edit note description"
              rows={4}
            />
          ) : (
            <p className="note-card__description">
              {description}
              <span className="note-card__edit-hint" aria-hidden="true">✎</span>
            </p>
          )}
        </div>
      </div>

      {/* Rejected Overlay */}
      {!approved && (
        <div className="note-card__rejected-overlay" aria-hidden="true">
          <span>REJECTED</span>
        </div>
      )}
    </article>
  );
}
