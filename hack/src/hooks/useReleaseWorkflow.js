/**
 * @file useReleaseWorkflow.js
 * @description Custom hook that owns the entire data lifecycle for the app.
 *
 * LIFECYCLE:
 *   [idle] -> [processing] -> [reviewing] -> [complete]
 *                          -> [error]
 *
 * STATE SHAPE (managed by useReducer):
 * {
 *   phase: 'idle' | 'processing' | 'reviewing' | 'complete' | 'error',
 *   rawInput: string,           — the raw text the user typed/pasted
 *   notes: Array<NoteItem>,     — structured AI output, enriched with UI state
 *   finalMarkdown: string,      — the generated markdown output
 *   errorMessage: string | null — error message if phase === 'error'
 * }
 *
 * NOTITEM SHAPE:
 * {
 *   id: string,          — stable UUID for React keys and dispatch targeting
 *   category: 'feature' | 'fix' | 'chore',
 *   title: string,       — editable
 *   description: string, — editable
 *   approved: boolean,   — human-in-the-loop toggle
 * }
 */

import { useReducer, useCallback } from 'react';
import { generateStructuredNotes } from '../services/annaAiService.js';

// ---------------------------------------------------------------------------
// ACTIONS
// ---------------------------------------------------------------------------
export const ACTIONS = {
  SET_RAW_INPUT: 'SET_RAW_INPUT',
  START_PROCESSING: 'START_PROCESSING',
  PROCESSING_SUCCESS: 'PROCESSING_SUCCESS',
  PROCESSING_ERROR: 'PROCESSING_ERROR',
  UPDATE_NOTE: 'UPDATE_NOTE',
  TOGGLE_APPROVAL: 'TOGGLE_APPROVAL',
  APPROVE_ALL: 'APPROVE_ALL',
  REJECT_ALL: 'REJECT_ALL',
  GENERATE_MARKDOWN: 'GENERATE_MARKDOWN',
  RESET: 'RESET',
};

// ---------------------------------------------------------------------------
// INITIAL STATE
// ---------------------------------------------------------------------------
const initialState = {
  phase: 'idle',
  rawInput: '',
  notes: [],
  finalMarkdown: '',
  errorMessage: null,
};

// ---------------------------------------------------------------------------
// REDUCER
// Pure function — no side effects. All state transitions live here.
// ---------------------------------------------------------------------------
function workflowReducer(state, action) {
  switch (action.type) {
    case ACTIONS.SET_RAW_INPUT:
      return { ...state, rawInput: action.payload };

    case ACTIONS.START_PROCESSING:
      return { ...state, phase: 'processing', errorMessage: null, notes: [] };

    case ACTIONS.PROCESSING_SUCCESS:
      return { ...state, phase: 'reviewing', notes: action.payload };

    case ACTIONS.PROCESSING_ERROR:
      return { ...state, phase: 'error', errorMessage: action.payload };

    case ACTIONS.UPDATE_NOTE:
      // Immutably update a single note's field (title or description)
      return {
        ...state,
        notes: state.notes.map((note) =>
          note.id === action.payload.id
            ? { ...note, [action.payload.field]: action.payload.value }
            : note
        ),
      };

    case ACTIONS.TOGGLE_APPROVAL:
      return {
        ...state,
        notes: state.notes.map((note) =>
          note.id === action.payload ? { ...note, approved: !note.approved } : note
        ),
      };

    case ACTIONS.APPROVE_ALL:
      return {
        ...state,
        notes: state.notes.map((note) => ({ ...note, approved: true })),
      };

    case ACTIONS.REJECT_ALL:
      return {
        ...state,
        notes: state.notes.map((note) => ({ ...note, approved: false })),
      };

    case ACTIONS.GENERATE_MARKDOWN:
      return { ...state, phase: 'complete', finalMarkdown: action.payload };

    case ACTIONS.RESET:
      return initialState;

    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// MARKDOWN GENERATOR
// Builds the final release note markdown from approved items only.
// ---------------------------------------------------------------------------
const CATEGORY_CONFIG = {
  feature: { emoji: '🚀', heading: 'Features' },
  fix: { emoji: '🐛', heading: 'Bug Fixes' },
  chore: { emoji: '🧹', heading: 'Chores & Maintenance' },
};

/**
 * Builds CHANGELOG-ready markdown from approved notes only.
 * Rejected cards are never included in the output.
 */
export function buildMarkdown(notes) {
  const approved = notes.filter((n) => n.approved);
  const rejectedCount = notes.length - approved.length;

  if (approved.length === 0) {
    return '> No items were approved for this release.\n>\n> Approve at least one card in the review board, then generate again.';
  }

  const grouped = { feature: [], fix: [], chore: [] };
  approved.forEach((note) => {
    if (grouped[note.category]) grouped[note.category].push(note);
  });

  const today = new Date().toISOString().split('T')[0];
  let md = `# Changelog\n\n`;
  md += `## [Unreleased] — ${today}\n\n`;
  md += `<!-- ${approved.length} approved · ${rejectedCount} excluded by review -->\n\n`;

  if (rejectedCount > 0) {
    md += `> **Review summary:** ${approved.length} item(s) included, ${rejectedCount} rejected item(s) omitted.\n\n`;
  }

  for (const [cat, items] of Object.entries(grouped)) {
    if (items.length === 0) continue;
    const { emoji, heading } = CATEGORY_CONFIG[cat];
    md += `### ${emoji} ${heading}\n\n`;
    items.forEach((item) => {
      const desc =
        item.description && item.description !== item.title
          ? ` — ${item.description}`
          : '';
      md += `- **${item.title}**${desc}\n`;
    });
    md += `\n`;
  }

  md += `---\n\n`;
  md += `*Generated by Release Note Sculptor · Anna AI Hackathon*\n`;

  return md.trim();
}

// ---------------------------------------------------------------------------
// HOOK
// ---------------------------------------------------------------------------
export function useReleaseWorkflow() {
  const [state, dispatch] = useReducer(workflowReducer, initialState);

  /**
   * Triggers the AI analysis pipeline.
   * Dispatches state transitions: START_PROCESSING -> SUCCESS | ERROR
   */
  const analyzeInput = useCallback(async () => {
    dispatch({ type: ACTIONS.START_PROCESSING });
    try {
      const structured = await generateStructuredNotes(state.rawInput);
      dispatch({ type: ACTIONS.PROCESSING_SUCCESS, payload: structured });
    } catch (err) {
      dispatch({ type: ACTIONS.PROCESSING_ERROR, payload: err.message });
    }
  }, [state.rawInput]);

  /**
   * Updates a single editable field on a note card.
   * @param {string} id - The note's UUID
   * @param {'title'|'description'} field - Which field to update
   * @param {string} value - The new value
   */
  const updateNote = useCallback((id, field, value) => {
    dispatch({ type: ACTIONS.UPDATE_NOTE, payload: { id, field, value } });
  }, []);

  /** Toggles a single note's approved/rejected state */
  const toggleApproval = useCallback((id) => {
    dispatch({ type: ACTIONS.TOGGLE_APPROVAL, payload: id });
  }, []);

  /** Marks all notes as approved */
  const approveAll = useCallback(() => dispatch({ type: ACTIONS.APPROVE_ALL }), []);

  /** Marks all notes as rejected */
  const rejectAll = useCallback(() => dispatch({ type: ACTIONS.REJECT_ALL }), []);

  /**
   * Generates the final markdown from all approved notes and transitions
   * the app to the 'complete' phase.
   */
  const generateMarkdown = useCallback(() => {
    const markdown = buildMarkdown(state.notes);
    dispatch({ type: ACTIONS.GENERATE_MARKDOWN, payload: markdown });
  }, [state.notes]);

  /** Resets everything back to the initial idle state */
  const reset = useCallback(() => dispatch({ type: ACTIONS.RESET }), []);

  /** Controlled input handler for the raw text area */
  const setRawInput = useCallback((value) => {
    dispatch({ type: ACTIONS.SET_RAW_INPUT, payload: value });
  }, []);

  return {
    state,
    analyzeInput,
    updateNote,
    toggleApproval,
    approveAll,
    rejectAll,
    generateMarkdown,
    reset,
    setRawInput,
  };
}
