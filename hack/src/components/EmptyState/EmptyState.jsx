/**
 * @file EmptyState.jsx
 * @description Renders the right-panel placeholder when there are no notes yet.
 * Changes its visual based on the current workflow phase.
 *
 * @prop {'idle'|'processing'|'error'} phase - Current workflow phase
 */

import React from 'react';
import './EmptyState.css';

const STATE_CONFIG = {
  idle: {
    icon: '✦',
    title: 'Ready to Sculpt',
    description:
      'Paste your Git diff or change list in the left panel, then click "Analyze with Anna AI". The structured release notes will appear here.',
    steps: [
      { icon: '📋', text: 'Paste your raw Git diff or change list' },
      { icon: '✦',  text: 'Anna AI parses and categorizes changes' },
      { icon: '✎',  text: 'Review, edit, and approve each card' },
      { icon: '⬇',  text: 'Generate the final Markdown output' },
    ],
  },
  processing: {
    icon: null, // spinner replaces icon
    title: 'Anna AI is Working...',
    description: 'Parsing your changes, running tool calls, and building structured categories.',
    steps: null,
  },
  error: {
    icon: '⚠',
    title: 'Something Went Wrong',
    description: 'An error occurred during analysis. Check the error message on the left and try again.',
    steps: null,
  },
};

export default function EmptyState({ phase }) {
  const config = STATE_CONFIG[phase] || STATE_CONFIG.idle;

  return (
    <div className={`empty-state empty-state--${phase}`} aria-label="Workspace placeholder">
      {/* Central icon / spinner */}
      <div className="empty-state__icon-wrapper" aria-hidden="true">
        {phase === 'processing' ? (
          <div className="empty-state__spinner">
            <div className="empty-state__spinner-ring" />
            <span className="empty-state__spinner-core">✦</span>
          </div>
        ) : (
          <span className="empty-state__icon">{config.icon}</span>
        )}
      </div>

      {/* Text */}
      <div className="empty-state__text">
        <h2 className="empty-state__title">{config.title}</h2>
        <p className="empty-state__description">{config.description}</p>
      </div>

      {/* Step guide (idle only) */}
      {config.steps && (
        <ol className="empty-state__steps" aria-label="How it works">
          {config.steps.map((step, i) => (
            <li key={i} className="empty-state__step">
              <span className="empty-state__step-icon" aria-hidden="true">{step.icon}</span>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
      )}

      {/* Processing visual detail */}
      {phase === 'processing' && (
        <div className="empty-state__processing-detail" aria-live="polite">
          <ToolCallSimulator />
        </div>
      )}
    </div>
  );
}

/**
 * A purely visual component that simulates Anna's tool-calling pipeline
 * to give the impression of real AI work happening.
 */
function ToolCallSimulator() {
  const steps = [
    { label: 'tool_call',    value: 'categorize_release_changes(rawChanges)' },
    { label: 'parsing',      value: 'Tokenizing diff hunks...' },
    { label: 'classifying',  value: 'feat | fix | chore inference...' },
    { label: 'structuring',  value: 'Building JSON output schema...' },
  ];

  return (
    <div className="tool-sim">
      {steps.map((step, i) => (
        <div
          key={i}
          className="tool-sim__line"
          style={{ animationDelay: `${i * 0.35}s` }}
        >
          <span className="tool-sim__key">{step.label}</span>
          <span className="tool-sim__sep">›</span>
          <span className="tool-sim__val">{step.value}</span>
        </div>
      ))}
    </div>
  );
}
