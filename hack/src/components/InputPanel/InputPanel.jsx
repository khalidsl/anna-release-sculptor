/**
 * @file InputPanel.jsx
 * @description The left-hand input panel of the workspace.
 * Renders the raw-text textarea, version/date fields, demo button, and Analyze CTA.
 *
 * @prop {string}   rawInput      - Controlled textarea value
 * @prop {Function} onInput       - onChange handler to update rawInput in state
 * @prop {Function} onAnalyze     - Triggers the AI analysis pipeline
 * @prop {Function} onReset       - Resets the entire workflow back to idle
 * @prop {string}   phase         - Current workflow phase
 * @prop {string}   errorMessage  - Error message to display when phase === 'error'
 * @prop {string}   version       - Release version string
 * @prop {Function} onVersionChange - Updates version in state
 * @prop {string}   releaseDate   - Release date ISO string
 * @prop {Function} onDateChange  - Updates release date in state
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

// Demo data — guaranteed to parse cleanly during live presentations
const DEMO_DATA = `feat(auth): add OAuth2 login with Google and GitHub
fix(api): resolve 500 error on /users endpoint when email is null
fix(ui): correct button alignment on mobile screens  
chore(deps): upgrade React to 18.3 and Vite to 5.2
docs: update API authentication guide with new OAuth flows
feat(dashboard): implement real-time notifications via WebSocket
fix(search): handle empty query edge case in global search`;

export default function InputPanel({
  rawInput,
  onInput,
  onAnalyze,
  onReset,
  phase,
  errorMessage,
  version,
  onVersionChange,
  releaseDate,
  onDateChange,
}) {
  const isProcessing = phase === 'processing';
  const isEditable   = phase !== 'processing';
  const showReset    = phase !== 'idle';
  const canAnalyze   = rawInput.trim().length >= 10 && !isProcessing;
  const isReanalyze  = phase === 'reviewing' || phase === 'complete';

  const handleLoadDemo = () => {
    onInput(DEMO_DATA);
  };

  return (
    <section className="input-panel" aria-label="Raw input panel">
      {/* Panel Header */}
      <div className="panel-header">
        <div className="panel-header__label">
          <span className="panel-header__step">01</span>
          <span className="panel-header__title">Raw Input</span>
        </div>
        <div className="input-panel__header-actions">
          <button
            className="btn btn--ghost btn--sm input-panel__demo-btn"
            onClick={handleLoadDemo}
            disabled={isProcessing}
            aria-label="Load demo data"
            title="Inject realistic sample commits for the demo"
          >
            ⚡ Load Demo
          </button>
          <span className="panel-header__hint">Git diff or change list</span>
        </div>
      </div>

      {/* Version + Date row */}
      <div className="input-panel__meta-row">
        <div className="input-panel__meta-field">
          <label htmlFor="release-version" className="input-panel__meta-label">
            Version
          </label>
          <input
            id="release-version"
            type="text"
            className="input-panel__meta-input"
            value={version}
            onChange={(e) => onVersionChange(e.target.value)}
            placeholder="1.0.0"
            disabled={isProcessing}
            aria-label="Release version"
            spellCheck={false}
          />
        </div>
        <div className="input-panel__meta-field">
          <label htmlFor="release-date" className="input-panel__meta-label">
            Release Date
          </label>
          <input
            id="release-date"
            type="date"
            className="input-panel__meta-input"
            value={releaseDate}
            onChange={(e) => onDateChange(e.target.value)}
            disabled={isProcessing}
            aria-label="Release date"
          />
        </div>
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
          rows={16}
        />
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

      {/* Processing Status — shows 3-step pipeline progress */}
      {isProcessing && (
        <div className="input-panel__processing-status" aria-live="polite">
          <div className="processing-dots">
            <span /><span /><span />
          </div>
          <div className="input-panel__pipeline-steps">
            <p className="input-panel__pipeline-label">Anna AI pipeline running...</p>
            <div className="input-panel__pipeline-track">
              <span className="pipeline-step pipeline-step--active">① Extract</span>
              <span className="pipeline-step--arrow">→</span>
              <span className="pipeline-step">② Categorize</span>
              <span className="pipeline-step--arrow">→</span>
              <span className="pipeline-step">③ Structure</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
