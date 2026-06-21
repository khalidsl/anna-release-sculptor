/**
 * @file NoteCard.jsx
 * @description A single categorized release note card.
 *
 * Features:
 *  - Visual category indicator (feature / fix / chore)
 *  - Confidence badge (High / Medium / Low) from AI pipeline
 *  - Category dropdown to reassign type (full human-in-the-loop)
 *  - Inline editing for title and description
 *  - Approve / Reject toggle
 *
 * @prop {Object}   note              - The note data object
 * @prop {string}   note.id           - Stable UUID
 * @prop {string}   note.category     - 'feature' | 'fix' | 'chore'
 * @prop {string}   note.title        - Editable title
 * @prop {string}   note.description  - Editable description
 * @prop {boolean}  note.approved     - Human-in-the-loop approval state
 * @prop {number}   [note.confidence] - 0–1 AI confidence score
 * @prop {Function} onUpdate          - (id, field, value) => void
 * @prop {Function} onToggleApproval  - (id) => void
 */

import React, { useState, useRef, useEffect } from 'react';
import './NoteCard.css';

const CATEGORY_META = {
  feature: { emoji: '🚀', label: 'Feature', colorClass: 'card--feature' },
  fix:     { emoji: '🐛', label: 'Bug Fix', colorClass: 'card--fix' },
  chore:   { emoji: '🧹', label: 'Chore',   colorClass: 'card--chore' },
};

/**
 * Returns confidence badge label and CSS class based on 0–1 score.
 */
function getConfidenceBadge(confidence) {
  if (confidence === undefined || confidence === null) return null;
  if (confidence >= 0.85) return { label: 'High', cls: 'confidence--high' };
  if (confidence >= 0.70) return { label: 'Medium', cls: 'confidence--medium' };
  return { label: 'Low · Review', cls: 'confidence--low' };
}

export default function NoteCard({ note, onUpdate, onToggleApproval }) {
  const { id, category, title, description, approved, confidence } = note;
  const meta = CATEGORY_META[category] || CATEGORY_META.chore;
  const confidenceBadge = getConfidenceBadge(confidence);

  const [editingField, setEditingField] = useState(null);
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  const titleRef = useRef(null);
  const descRef  = useRef(null);
  const menuRef  = useRef(null);

  useEffect(() => {
    if (editingField === 'title' && titleRef.current) titleRef.current.focus();
    if (editingField === 'description' && descRef.current) descRef.current.focus();
  }, [editingField]);

  // Close category menu on outside click
  useEffect(() => {
    if (!showCategoryMenu) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowCategoryMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showCategoryMenu]);

  const handleBlur = () => setEditingField(null);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') setEditingField(null);
    if (e.key === 'Enter' && editingField === 'title') {
      e.preventDefault();
      setEditingField(null);
    }
  };

  const handleCategoryChange = (newCategory) => {
    onUpdate(id, 'category', newCategory);
    setShowCategoryMenu(false);
  };

  return (
    <article
      className={`note-card ${meta.colorClass} ${!approved ? 'note-card--rejected' : ''}`}
      aria-label={`${meta.label}: ${title}`}
    >
      {/* Card Header */}
      <div className="note-card__header">
        <div className="note-card__header-left">
          {/* Category badge — clickable to change category */}
          <div className="note-card__category-wrapper" ref={menuRef}>
            <button
              className="note-card__category-badge"
              onClick={() => setShowCategoryMenu((v) => !v)}
              title="Click to change category"
              aria-haspopup="listbox"
              aria-expanded={showCategoryMenu}
            >
              <span className="note-card__emoji" aria-hidden="true">{meta.emoji}</span>
              {meta.label}
              <span className="note-card__category-chevron" aria-hidden="true">▾</span>
            </button>

            {showCategoryMenu && (
              <div className="note-card__category-menu" role="listbox" aria-label="Change category">
                {Object.entries(CATEGORY_META).map(([key, m]) => (
                  <button
                    key={key}
                    className={`note-card__category-option ${key === category ? 'selected' : ''}`}
                    onClick={() => handleCategoryChange(key)}
                    role="option"
                    aria-selected={key === category}
                  >
                    <span aria-hidden="true">{m.emoji}</span> {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Confidence badge */}
          {confidenceBadge && (
            <span
              className={`note-card__confidence ${confidenceBadge.cls}`}
              title={`AI confidence: ${Math.round((confidence ?? 0) * 100)}%`}
            >
              {confidenceBadge.label}
            </span>
          )}
        </div>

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
