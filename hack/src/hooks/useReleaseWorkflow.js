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
 *   version: string,            — release version (e.g. '1.2.0')
 *   releaseDate: string,        — ISO date string (e.g. '2026-06-21')
 *   analysisMeta: object | null — metadata from the AI pipeline run
 * }
 *
 * NOTITEM SHAPE:
 * {
 *   id: string,          — stable UUID for React keys and dispatch targeting
 *   category: 'feature' | 'fix' | 'chore',
 *   title: string,       — editable
 *   description: string, — editable
 *   approved: boolean,   — human-in-the-loop toggle
 *   confidence: number,  — 0–1 AI confidence score (optional)
 * }
 */

import { useReducer, useCallback } from 'react';
import { generateStructuredNotes } from '../services/annaAiService.js';

// ---------------------------------------------------------------------------
// ACTIONS
// ---------------------------------------------------------------------------
export const ACTIONS = {
  SET_RAW_INPUT:    'SET_RAW_INPUT',
  SET_VERSION:      'SET_VERSION',
  SET_RELEASE_DATE: 'SET_RELEASE_DATE',
  START_PROCESSING: 'START_PROCESSING',
  PROCESSING_SUCCESS: 'PROCESSING_SUCCESS',
  PROCESSING_ERROR:   'PROCESSING_ERROR',
  MERGE_NOTES:      'MERGE_NOTES',
  UPDATE_NOTE:      'UPDATE_NOTE',
  TOGGLE_APPROVAL:  'TOGGLE_APPROVAL',
  APPROVE_ALL:      'APPROVE_ALL',
  REJECT_ALL:       'REJECT_ALL',
  GENERATE_MARKDOWN:'GENERATE_MARKDOWN',
  RESET:            'RESET',
};

// ---------------------------------------------------------------------------
// INITIAL STATE
// ---------------------------------------------------------------------------
const today = new Date().toISOString().split('T')[0];

const initialState = {
  phase:        'idle',
  rawInput:     '',
  notes:        [],
  finalMarkdown:'',
  errorMessage: null,
  version:      '1.0.0',
  releaseDate:  today,
  analysisMeta: null,
};

// ---------------------------------------------------------------------------
// REDUCER
// Pure function — no side effects. All state transitions live here.
// ---------------------------------------------------------------------------
function workflowReducer(state, action) {
  switch (action.type) {
    case ACTIONS.SET_RAW_INPUT:
      return { ...state, rawInput: action.payload };

    case ACTIONS.SET_VERSION:
      return { ...state, version: action.payload };

    case ACTIONS.SET_RELEASE_DATE:
      return { ...state, releaseDate: action.payload };

    case ACTIONS.START_PROCESSING:
      return { ...state, phase: 'processing', errorMessage: null };
      // NOTE: notes are NOT cleared here — cleared only when MERGE replaces them

    case ACTIONS.PROCESSING_SUCCESS:
      return {
        ...state,
        phase: 'reviewing',
        analysisMeta: action.payload.meta,
        notes: action.payload.notes,
      };

    case ACTIONS.PROCESSING_ERROR:
      return { ...state, phase: 'error', errorMessage: action.payload };

    /**
     * MERGE_NOTES — smart merge:
     * - New AI cards that share a (normalized) title with an existing user-edited
     *   card are skipped so the user's edits are preserved.
     * - Genuinely new cards are appended.
     */
    case ACTIONS.MERGE_NOTES: {
      const incoming = action.payload;
      const existingTitles = new Set(
        state.notes.map((n) => n.title.toLowerCase().trim())
      );
      const toAdd = incoming.filter(
        (n) => !existingTitles.has(n.title.toLowerCase().trim())
      );
      return {
        ...state,
        phase: 'reviewing',
        notes: [...state.notes, ...toAdd],
      };
    }

    case ACTIONS.UPDATE_NOTE:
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
// Builds Keep a Changelog-style markdown from approved items only.
// ---------------------------------------------------------------------------
const CATEGORY_CONFIG = {
  feature: { heading: 'Added',   keepAChangelog: 'Added'   },
  fix:     { heading: 'Fixed',   keepAChangelog: 'Fixed'   },
  chore:   { heading: 'Changed', keepAChangelog: 'Changed' },
};

/**
 * Builds CHANGELOG-ready markdown (Keep a Changelog format).
 * Rejected cards are never included.
 *
 * @param {Array}  notes       - All notes (approved + rejected)
 * @param {string} version     - e.g. '1.2.0'
 * @param {string} releaseDate - ISO date string e.g. '2026-06-21'
 * @returns {{ markdown: string, stats: { added: number, fixed: number, changed: number } }}
 */
export function buildMarkdown(notes, version = '1.0.0', releaseDate = today) {
  const approved = notes.filter((n) => n.approved);
  const rejectedCount = notes.length - approved.length;

  if (approved.length === 0) {
    return {
      markdown: '> No items were approved for this release.\n>\n> Approve at least one card in the review board, then generate again.',
      stats: { added: 0, fixed: 0, changed: 0 },
    };
  }

  const grouped = { feature: [], fix: [], chore: [] };
  approved.forEach((note) => {
    if (grouped[note.category]) grouped[note.category].push(note);
  });

  const versionLabel = version ? `[${version}]` : '[Unreleased]';
  let md = `# Changelog\n\n`;
  md += `## ${versionLabel} — ${releaseDate}\n\n`;
  md += `<!-- ${approved.length} approved · ${rejectedCount} excluded by review -->\n\n`;

  if (rejectedCount > 0) {
    md += `> **Review summary:** ${approved.length} item(s) included, ${rejectedCount} rejected item(s) omitted.\n\n`;
  }

  const stats = { added: 0, fixed: 0, changed: 0 };

  for (const [cat, items] of Object.entries(grouped)) {
    if (items.length === 0) continue;
    const { heading } = CATEGORY_CONFIG[cat];
    md += `### ${heading}\n\n`;
    items.forEach((item) => {
      const desc =
        item.description && item.description !== item.title
          ? ` — ${item.description}`
          : '';
      md += `- **${item.title}**${desc}\n`;
    });
    md += `\n`;

    if (cat === 'feature') stats.added += items.length;
    else if (cat === 'fix') stats.fixed += items.length;
    else stats.changed += items.length;
  }

  md += `---\n\n`;
  md += `*Generated by Release Note Sculptor · Anna AI Hackathon*\n`;

  return { markdown: md.trim(), stats };
}

// ---------------------------------------------------------------------------
// HOOK
// ---------------------------------------------------------------------------
export function useReleaseWorkflow() {
  const [state, dispatch] = useReducer(workflowReducer, initialState);

  /**
   * Triggers the AI analysis pipeline.
   * On re-analyze (reviewing phase): MERGES new cards with existing edited ones.
   * On fresh analysis: replaces notes.
   */
  const analyzeInput = useCallback(async () => {
    const isReanalyze = state.phase === 'reviewing' || state.phase === 'complete';
    dispatch({ type: ACTIONS.START_PROCESSING });

    try {
      const structured = await generateStructuredNotes(state.rawInput);

      const meta = {
        itemCount: structured.length,
        avgConfidence: structured.length > 0
          ? parseFloat(
              (structured.reduce((s, n) => s + (n.confidence || 0.8), 0) / structured.length).toFixed(2)
            )
          : 0,
        timestamp: new Date().toISOString(),
      };

      if (isReanalyze && state.notes.length > 0) {
        // Smart merge — preserve user edits
        dispatch({ type: ACTIONS.MERGE_NOTES, payload: structured });
        // Also update meta without changing notes array
        dispatch({ type: ACTIONS.PROCESSING_SUCCESS, payload: { notes: [...state.notes, ...structured.filter(n => !state.notes.some(e => e.title.toLowerCase() === n.title.toLowerCase()))], meta } });
      } else {
        dispatch({ type: ACTIONS.PROCESSING_SUCCESS, payload: { notes: structured, meta } });
      }
    } catch (err) {
      dispatch({ type: ACTIONS.PROCESSING_ERROR, payload: err.message });
    }
  }, [state.rawInput, state.phase, state.notes]);

  /** Updates a single editable field on a note card */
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
   * Generates the final markdown from all approved notes.
   * Passes version and releaseDate for Keep a Changelog format.
   */
  const generateMarkdown = useCallback(() => {
    const result = buildMarkdown(state.notes, state.version, state.releaseDate);
    dispatch({ type: ACTIONS.GENERATE_MARKDOWN, payload: result.markdown });
    // stats are available via result.stats if needed
  }, [state.notes, state.version, state.releaseDate]);

  /** Resets everything back to initial idle state */
  const reset = useCallback(() => dispatch({ type: ACTIONS.RESET }), []);

  /** Controlled input handler for the raw text area */
  const setRawInput = useCallback((value) => {
    dispatch({ type: ACTIONS.SET_RAW_INPUT, payload: value });
  }, []);

  /** Update the version string */
  const setVersion = useCallback((value) => {
    dispatch({ type: ACTIONS.SET_VERSION, payload: value });
  }, []);

  /** Update the release date */
  const setReleaseDate = useCallback((value) => {
    dispatch({ type: ACTIONS.SET_RELEASE_DATE, payload: value });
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
    setVersion,
    setReleaseDate,
  };
}
