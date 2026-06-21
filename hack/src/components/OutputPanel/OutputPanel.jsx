/**
 * @file OutputPanel.jsx
 * @description The final output panel — displayed when phase === 'complete'.
 *
 * Features:
 *  - Generated Markdown in a syntax-highlighted code block
 *  - Copy to Clipboard (navigator.clipboard API)
 *  - Download as CHANGELOG.md
 *  - Stats banner (X added, Y fixed, Z changed)
 *
 * @prop {string}   markdown      - The final generated markdown string
 * @prop {Function} onReset       - Resets the workflow back to idle
 * @prop {object}   reviewSummary - { included, excluded } counts
 * @prop {object}   [stats]       - { added, fixed, changed } from buildMarkdown
 * @prop {string}   [version]     - Release version for the download filename
 */

import React, { useState } from 'react';
import './OutputPanel.css';

export default function OutputPanel({ markdown, onReset, reviewSummary, stats, version }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
    } catch {
      // Fallback for restricted contexts
      const el = document.createElement('textarea');
      el.value = markdown;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const filename = version ? `CHANGELOG-${version}.md` : 'CHANGELOG.md';
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href     = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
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
            {copied ? '✓ Copied!' : '⎘ Copy'}
          </button>
          <button
            className="btn btn--sm btn--ghost output-panel__download-btn"
            onClick={handleDownload}
            aria-label="Download CHANGELOG.md"
            title={`Download as ${version ? `CHANGELOG-${version}.md` : 'CHANGELOG.md'}`}
          >
            ↓ Download .md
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

      {/* Stats Row */}
      {stats && (
        <div className="output-panel__stats" role="status" aria-label="Release stats">
          <div className="output-panel__stat output-panel__stat--added">
            <span className="output-panel__stat-count">{stats.added}</span>
            <span className="output-panel__stat-label">Added</span>
          </div>
          <div className="output-panel__stat output-panel__stat--fixed">
            <span className="output-panel__stat-count">{stats.fixed}</span>
            <span className="output-panel__stat-label">Fixed</span>
          </div>
          <div className="output-panel__stat output-panel__stat--changed">
            <span className="output-panel__stat-count">{stats.changed}</span>
            <span className="output-panel__stat-label">Changed</span>
          </div>
        </div>
      )}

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
              <strong>{reviewSummary.included}</strong> approved item(s) included.
              {reviewSummary.excluded > 0 && (
                <> <strong>{reviewSummary.excluded}</strong> rejected item(s) omitted.</>
              )}{' '}
              Copy or download the Markdown above into your <code>CHANGELOG.md</code>, GitHub Release, or PR.
            </>
          ) : (
            <>
              Release notes generated. Copy or download the Markdown above into your{' '}
              <code>CHANGELOG.md</code>, GitHub Release, or PR description.
            </>
          )}
        </span>
      </div>
    </section>
  );
}
