/**
 * @file InputPanel.jsx
 * @description The left-hand input panel of the workspace.
 * Renders the raw-text textarea, example placeholder, and the "Analyze" CTA button.
 * Also displays an error state if the AI service throws.
 *
 * @prop {string}   rawInput    - Controlled textarea value
 * @prop {Function} onInput     - onChange handler to update rawInput in state
 * @prop {Function} onAnalyze   - Triggers the AI analysis pipeline
 * @prop {Function} onReset     - Resets the entire workflow back to idle
 * @prop {string}   phase       - Current workflow phase ('idle'|'processing'|'reviewing'|'complete'|'error')
 * @prop {string}   errorMessage - Error message to display when phase === 'error'
 */

import React from 'react';
import './InputPanel.css';

const PLACEHOLDER_TEXT = `Paste your Git diff or change list here...

Example:
feat: add OAuth 2.0 login with Google and GitHub
fix: resolve race condition in useFetchData hook
chore: upgrade React to v18.3 and Vite to v5.2
fix: correct date format for non-US locales
feat: implement dark mode with localStorage persistence
chore: add Husky pre-commit hooks for ESLint`;

export default function InputPanel({
  rawInput,
  onInput,
  onAnalyze,
  onReset,
  phase,
  errorMessage,
}) {
  const isProcessing = phase === 'processing';
  const isEditable = phase !== 'processing';
  const showReset = phase !== 'idle';
  const canAnalyze = rawInput.trim().length >= 10 && !isProcessing;
  const isReanalyze = phase === 'reviewing' || phase === 'complete';

  return (
    <section className="input-panel" aria-label="Raw input panel">
      {/* Panel Header */}
      <div className="panel-header">
        <div className="panel-header__label">
          <span className="panel-header__step">01</span>
          <span className="panel-header__title">Raw Input</span>
        </div>
        <span className="panel-header__hint">Git diff or change list</span>
      </div>

      {/* Textarea */}
      <div className="input-panel__textarea-wrapper">
        <textarea
          className="input-panel__textarea"
          value={rawInput}
          onChange={(e) => onInput(e.target.value)}
          placeholder={PLACEHOLDER_TEXT}
          disabled={!isEditable}
          aria-label="Paste your Git diff or change list"
          spellCheck={false}
          rows={18}
        />
        {/* Character count badge */}
        {rawInput.length > 0 && (
          <span className="input-panel__char-count">{rawInput.length} chars</span>
        )}
      </div>

      {/* Error Message */}
      {phase === 'error' && errorMessage && (
        <div className="input-panel__error" role="alert">
          <span className="input-panel__error-icon">⚠</span>
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="input-panel__actions">
        {showReset && (
          <button
            className="btn btn--ghost"
            onClick={onReset}
            disabled={isProcessing}
            aria-label="Reset workspace"
          >
            ↺ Reset
          </button>
        )}
        <button
          className={`btn btn--primary ${isProcessing ? 'btn--loading' : ''}`}
          onClick={onAnalyze}
          disabled={!canAnalyze || isProcessing}
          aria-busy={isProcessing}
          aria-label="Analyze input with Anna AI"
        >
          {isProcessing ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Analyzing...
            </>
          ) : isReanalyze ? (
            <>↻ Re-analyze Input</>
          ) : (
            <>✦ Analyze with Anna AI</>
          )}
        </button>
      </div>

      {/* Processing Status */}
      {isProcessing && (
        <div className="input-panel__processing-status" aria-live="polite">
          <div className="processing-dots">
            <span /><span /><span />
          </div>
          <p>Anna AI is parsing and categorizing your changes...</p>
        </div>
      )}
    </section>
  );
}
