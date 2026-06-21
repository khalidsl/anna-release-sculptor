/**
 * @file OutputPanel.jsx
 * @description The final output panel — displayed when phase === 'complete'.
 *
 * Shows the generated Markdown in a syntax-highlighted code block.
 * Provides Copy to Clipboard and Start Over actions.
 *
 * @prop {string}   markdown - The final generated markdown string
 * @prop {Function} onReset  - Resets the workflow back to idle
 */

import React, { useState } from 'react';
import './OutputPanel.css';

export default function OutputPanel({ markdown, onReset, reviewSummary }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for environments without clipboard API
      const el = document.createElement('textarea');
      el.value = markdown;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section className="output-panel" aria-label="Generated release notes output">
      {/* Panel Header */}
      <div className="panel-header output-panel__header">
        <div className="panel-header__label">
          <span className="panel-header__step panel-header__step--complete">✓ 03</span>
          <span className="panel-header__title">Generated Release Notes</span>
        </div>
        <div className="output-panel__actions">
          <button
            className={`btn btn--sm ${copied ? 'btn--success' : 'btn--ghost'}`}
            onClick={handleCopy}
            aria-label="Copy markdown to clipboard"
          >
            {copied ? '✓ Copied!' : '⎘ Copy Markdown'}
          </button>
          <button
            className="btn btn--sm btn--ghost"
            onClick={onReset}
            aria-label="Start over with a new analysis"
          >
            ↺ Start Over
          </button>
        </div>
      </div>

      {/* Markdown Output */}
      <div className="output-panel__body">
        <pre className="output-panel__code">
          <code>{markdown}</code>
        </pre>
      </div>

      {/* Success banner */}
      <div className="output-panel__success-banner" role="status" aria-live="polite">
        <span className="output-panel__success-icon" aria-hidden="true">✦</span>
        <span>
          {reviewSummary ? (
            <>
              <strong>{reviewSummary.included}</strong> approved item(s) included in this output.
              {reviewSummary.excluded > 0 && (
                <>
                  {' '}
                  <strong>{reviewSummary.excluded}</strong> rejected item(s) were excluded.
                </>
              )}{' '}
              Copy the Markdown above into your <code>CHANGELOG.md</code>, GitHub Release, or PR.
            </>
          ) : (
            <>
              Release notes generated successfully. Copy the Markdown above and paste it into
              your <code>CHANGELOG.md</code>, GitHub Release, or PR description.
            </>
          )}
        </span>
      </div>
    </section>
  );
}
