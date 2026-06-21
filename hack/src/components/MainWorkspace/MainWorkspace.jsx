/**
 * @file MainWorkspace.jsx
 * @description The root workspace component. Orchestrates the full workflow.
 *
 * LAYOUT:
 *  ┌─────────────────────────────────────────────────────────┐
 *  │  [Phase: idle / processing / error]                     │
 *  │  ┌──────────────────┐  ┌────────────────────────────┐  │
 *  │  │  InputPanel      │  │  EmptyState / ReviewBoard  │  │
 *  │  └──────────────────┘  └────────────────────────────┘  │
 *  ├─────────────────────────────────────────────────────────┤
 *  │  [Phase: complete]                                      │
 *  │  ┌──────────────────┐  ┌────────────────────────────┐  │
 *  │  │  InputPanel      │  │  OutputPanel               │  │
 *  │  └──────────────────┘  └────────────────────────────┘  │
 *  └─────────────────────────────────────────────────────────┘
 *
 * Smart container: holds no state — all logic delegated to useReleaseWorkflow.
 */

import React from 'react';
import { useReleaseWorkflow, buildMarkdown } from '../../hooks/useReleaseWorkflow.js';
import InputPanel    from '../InputPanel/InputPanel.jsx';
import ReviewBoard   from '../ReviewBoard/ReviewBoard.jsx';
import OutputPanel   from '../OutputPanel/OutputPanel.jsx';
import EmptyState    from '../EmptyState/EmptyState.jsx';
import './MainWorkspace.css';

export default function MainWorkspace() {
  const {
    state,
    analyzeInput,
    updateNote,
    toggleApproval,
    approveAll,
    rejectAll,
    generateMarkdown,
    reset,
    setRawInput,
    setVersion,
    setReleaseDate,
  } = useReleaseWorkflow();

  const { phase, rawInput, notes, finalMarkdown, errorMessage, version, releaseDate, analysisMeta } = state;

  // Compute stats from current approved notes (for OutputPanel display)
  const outputStats = (() => {
    if (phase !== 'complete') return null;
    const { stats } = buildMarkdown(notes, version, releaseDate);
    return stats;
  })();

  const renderRightPanel = () => {
    switch (phase) {
      case 'reviewing':
        return (
          <ReviewBoard
            notes={notes}
            onUpdate={updateNote}
            onToggleApproval={toggleApproval}
            onApproveAll={approveAll}
            onRejectAll={rejectAll}
            onGenerateMarkdown={generateMarkdown}
          />
        );
      case 'complete': {
        const included = notes.filter((n) => n.approved).length;
        const excluded = notes.length - included;
        return (
          <OutputPanel
            markdown={finalMarkdown}
            onReset={reset}
            reviewSummary={{ included, excluded }}
            stats={outputStats}
            version={version}
          />
        );
      }
      case 'idle':
      case 'processing':
      case 'error':
      default:
        return <EmptyState phase={phase} />;
    }
  };

  return (
    <div className="workspace">
      {/* Pipeline Status Bar */}
      <PipelineStatusBar phase={phase} noteCount={notes.length} analysisMeta={analysisMeta} />

      {/* Two-column layout */}
      <div className="workspace__layout">
        {/* Left: Input */}
        <div className="workspace__panel workspace__panel--input">
          <InputPanel
            rawInput={rawInput}
            onInput={setRawInput}
            onAnalyze={analyzeInput}
            onReset={reset}
            phase={phase}
            errorMessage={errorMessage}
            version={version}
            onVersionChange={setVersion}
            releaseDate={releaseDate}
            onDateChange={setReleaseDate}
          />
        </div>

        {/* Right: Dynamic output */}
        <div className="workspace__panel workspace__panel--output">
          {renderRightPanel()}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SUB-COMPONENT: Pipeline Status Bar
// ---------------------------------------------------------------------------
const PHASES = [
  { key: 'idle',       label: 'Input',     step: 1 },
  { key: 'processing', label: 'Analyzing', step: 2 },
  { key: 'reviewing',  label: 'Review',    step: 3 },
  { key: 'complete',   label: 'Output',    step: 4 },
];

function PipelineStatusBar({ phase, noteCount, analysisMeta }) {
  const activeStep = PHASES.find((p) => p.key === phase)?.step ?? 1;

  return (
    <div className="pipeline-bar" role="navigation" aria-label="Workflow progress">
      {PHASES.map(({ key, label, step }, index) => {
        const isComplete = activeStep > step;
        const isActive   = activeStep === step;
        const isError    = phase === 'error' && step === 2;

        return (
          <React.Fragment key={key}>
            {index > 0 && (
              <div className={`pipeline-bar__connector ${isComplete ? 'complete' : ''}`} aria-hidden="true" />
            )}
            <div
              className={`pipeline-bar__step
                ${isActive   ? 'active'   : ''}
                ${isComplete ? 'complete' : ''}
                ${isError    ? 'error'    : ''}
              `}
              aria-current={isActive ? 'step' : undefined}
            >
              <div className="pipeline-bar__dot">
                {isComplete ? '✓' : isError ? '!' : step}
              </div>
              <span className="pipeline-bar__label">
                {label}
                {key === 'reviewing' && noteCount > 0 && (
                  <span className="pipeline-bar__count"> ({noteCount})</span>
                )}
              </span>
            </div>
          </React.Fragment>
        );
      })}

      {/* Analysis meta badge — shown after successful processing */}
      {analysisMeta && phase === 'reviewing' && (
        <div className="pipeline-bar__meta" title={`Analyzed at ${analysisMeta.timestamp}`}>
          <span className="pipeline-bar__meta-item">
            {analysisMeta.itemCount} items
          </span>
          <span className="pipeline-bar__meta-separator">·</span>
          <span className="pipeline-bar__meta-item">
            avg {Math.round((analysisMeta.avgConfidence ?? 0) * 100)}% confidence
          </span>
        </div>
      )}
    </div>
  );
}
