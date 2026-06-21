/**
 * @file ReviewBoard.jsx
 * @description The Human-in-the-Loop review board (Kanban-style columns).
 *
 * Renders the structured AI output as three category columns:
 *   🚀 Features | 🐛 Bug Fixes | 🧹 Chores
 *
 * Also provides bulk action controls (Approve All / Reject All) and
 * the "Generate Final Markdown" CTA.
 *
 * @prop {Array}    notes              - Array of structured note objects from AI
 * @prop {Function} onUpdate           - (id, field, value) => void
 * @prop {Function} onToggleApproval   - (id) => void
 * @prop {Function} onApproveAll       - () => void
 * @prop {Function} onRejectAll        - () => void
 * @prop {Function} onGenerateMarkdown - () => void
 */

import React from 'react';
import NoteCard from '../NoteCard/NoteCard.jsx';
import './ReviewBoard.css';

// Column definitions — order matters for display
const COLUMNS = [
  { category: 'feature', emoji: '🚀', label: 'Features',          colorClass: 'col--feature' },
  { category: 'fix',     emoji: '🐛', label: 'Bug Fixes',         colorClass: 'col--fix' },
  { category: 'chore',   emoji: '🧹', label: 'Chores & Maint.',   colorClass: 'col--chore' },
];

export default function ReviewBoard({
  notes,
  onUpdate,
  onToggleApproval,
  onApproveAll,
  onRejectAll,
  onGenerateMarkdown,
}) {
  const approvedCount = notes.filter((n) => n.approved).length;
  const totalCount = notes.length;

  return (
    <section className="review-board" aria-label="AI-generated review board">
      {/* Board Header */}
      <div className="review-board__header">
        <div className="review-board__header-left">
          <div className="panel-header__label">
            <span className="panel-header__step">02</span>
            <span className="panel-header__title">Review & Edit</span>
          </div>
          <span className="review-board__item-count">
            <strong>{approvedCount}</strong> / {totalCount} approved
          </span>
        </div>

        {/* Bulk Actions */}
        <div className="review-board__bulk-actions">
          <button className="btn btn--sm btn--ghost" onClick={onApproveAll}>
            ✓ All
          </button>
          <button className="btn btn--sm btn--ghost btn--danger" onClick={onRejectAll}>
            ✕ All
          </button>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="review-board__columns">
        {COLUMNS.map(({ category, emoji, label, colorClass }) => {
          const colNotes = notes.filter((n) => n.category === category);
          const colApproved = colNotes.filter((n) => n.approved).length;

          return (
            <div key={category} className={`kanban-column ${colorClass}`}>
              {/* Column Header */}
              <div className="kanban-column__header">
                <span className="kanban-column__icon" aria-hidden="true">{emoji}</span>
                <span className="kanban-column__label">{label}</span>
                <span className="kanban-column__badge">
                  {colApproved}/{colNotes.length}
                </span>
              </div>

              {/* Cards */}
              <div className="kanban-column__cards" role="list">
                {colNotes.length === 0 ? (
                  <div className="kanban-column__empty" aria-label="No items in this category">
                    <span>No {label.toLowerCase()} detected</span>
                  </div>
                ) : (
                  colNotes.map((note) => (
                    <div key={note.id} role="listitem">
                      <NoteCard
                        note={note}
                        onUpdate={onUpdate}
                        onToggleApproval={onToggleApproval}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Generate CTA */}
      <div className="review-board__footer">
        <p className="review-board__footer-hint">
          {approvedCount === 0
            ? 'Approve at least one item to generate release notes.'
            : `${approvedCount} item(s) will be included in CHANGELOG.md · ${totalCount - approvedCount} rejected item(s) will be omitted.`}
        </p>
        <button
          className="btn btn--primary btn--generate"
          onClick={onGenerateMarkdown}
          disabled={approvedCount === 0}
          aria-label="Generate final release note markdown"
        >
          ⬇ Generate Final Markdown
        </button>
      </div>
    </section>
  );
}
