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
 * This component is the "smart" container. It holds no state itself —
 * all state and logic is delegated to the `useReleaseWorkflow` hook.
 */

import React from 'react';
import { useReleaseWorkflow } from '../../hooks/useReleaseWorkflow.js';
import InputPanel from '../InputPanel/InputPanel.jsx';
import ReviewBoard from '../ReviewBoard/ReviewBoard.jsx';
import OutputPanel from '../OutputPanel/OutputPanel.jsx';
import EmptyState from '../EmptyState/EmptyState.jsx';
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
  } = useReleaseWorkflow();

  const { phase, rawInput, notes, finalMarkdown, errorMessage } = state;

  // Determine what to render in the right panel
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
      <PipelineStatusBar phase={phase} noteCount={notes.length} />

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
          />
        </div>

        {/* Right: Dynamic output (empty → review board → output) */}
        <div className="workspace__panel workspace__panel--output">
          {renderRightPanel()}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SUB-COMPONENT: Pipeline Status Bar
// Purely presentational — shows the current phase of the workflow.
// ---------------------------------------------------------------------------
const PHASES = [
  { key: 'idle',       label: 'Input',     step: 1 },
  { key: 'processing', label: 'Analyzing', step: 2 },
  { key: 'reviewing',  label: 'Review',    step: 3 },
  { key: 'complete',   label: 'Output',    step: 4 },
];

function PipelineStatusBar({ phase, noteCount }) {
  const activeStep = PHASES.find((p) => p.key === phase)?.step ?? 1;

  return (
    <div className="pipeline-bar" role="navigation" aria-label="Workflow progress">
      {PHASES.map(({ key, label, step }, index) => {
        const isComplete = activeStep > step;
        const isActive = activeStep === step;
        const isError = phase === 'error' && step === 2;

        return (
          <React.Fragment key={key}>
            {index > 0 && (
              <div className={`pipeline-bar__connector ${isComplete ? 'complete' : ''}`} aria-hidden="true" />
            )}
            <div
              className={`pipeline-bar__step
                ${isActive ? 'active' : ''}
                ${isComplete ? 'complete' : ''}
                ${isError ? 'error' : ''}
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
    </div>
  );
}
