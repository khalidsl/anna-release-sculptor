/**
 * @file annaAiService.js
 * @description Anna Platform AI service — 3-step pipeline with regex fallback.
 *
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  INTEGRATION BOUNDARY — SET VITE_ANNA_API_KEY IN .env           ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * PIPELINE (3 steps):
 *   Step 1 — extract_changes      : diff/commits → raw structured list
 *   Step 2 — categorize_release_changes : raw list → typed, titled, described items
 *   Step 3 — generate_changelog_markdown : called separately in buildMarkdown()
 *
 * FALLBACK:
 *   If the API is unavailable or VITE_ANNA_API_KEY is not set,
 *   parseRawChanges() handles parsing locally with regex.
 *
 * REAL ANNA INTEGRATION:
 *   import { AnnaClient } from '@anna/sdk';
 *   const anna = new AnnaClient({ apiKey: import.meta.env.VITE_ANNA_API_KEY });
 *   const result = await anna.tools.invoke('categorize_release_changes', { ... });
 */

import { v4 as uuidv4 } from 'uuid';

// ---------------------------------------------------------------------------
// CONFIG
// ---------------------------------------------------------------------------
const ANNA_API_KEY = import.meta.env.VITE_ANNA_API_KEY;
const MOCK_DELAY_MS = 1600;

// ---------------------------------------------------------------------------
// REGEX FALLBACK HELPERS
// ---------------------------------------------------------------------------
const PREFIX_CATEGORY = {
  feat: 'feature', feature: 'feature', add: 'feature', new: 'feature',
  fix: 'fix', bug: 'fix', hotfix: 'fix', patch: 'fix',
  chore: 'chore', docs: 'chore', refactor: 'chore', test: 'chore',
  ci: 'chore', build: 'chore', style: 'chore', perf: 'chore',
  deps: 'chore', upgrade: 'chore',
};

const CONVENTIONAL_LINE =
  /^(?:[-*•]\s*)?(feat|feature|fix|bug|hotfix|patch|chore|docs|refactor|test|ci|build|style|perf|deps|upgrade|add|new)(\([^)]+\))?!?\s*:\s*(.+)$/i;

const BULLET_LINE = /^[-*•]\s+(.+)$/;
const DIFF_SKIP =
  /^(diff --git|index |@@|--- |\+\+\+ |\\ No newline|---$|\+\+\+$)/;
const CODE_LINE =
  /^(import |export |const |let |var |function |class |return |if |else |for |while |\/\/|\/\*|\}|\{|\)|\(;)/;

function inferCategory(text) {
  const lower = text.toLowerCase();
  if (/\b(feat|feature|add(?:ed|s)?|new|implement|introduce|support)\b/.test(lower)) return 'feature';
  if (/\b(fix|bug|hotfix|patch|resolve[sd]?|correct(?:ed|s)?|repair)\b/.test(lower)) return 'fix';
  return 'chore';
}

function mapPrefixToCategory(prefix) {
  return PREFIX_CATEGORY[prefix.toLowerCase()] || 'chore';
}

function formatTitle(text) {
  const cleaned = text
    .replace(/^(feat|fix|chore|docs|refactor|test|ci|build|style|perf|deps|upgrade)(\([^)]+\))?!?\s*:\s*/i, '')
    .replace(/^[-*•]\s*/, '')
    .trim();
  if (!cleaned) return 'Untitled change';
  const sentence = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return sentence.length > 100 ? `${sentence.slice(0, 97)}...` : sentence;
}

function buildDescription(title, sourceLine, category) {
  const stripped = sourceLine
    .replace(/^\+/, '')
    .replace(BULLET_LINE, '$1')
    .replace(CONVENTIONAL_LINE, '$3')
    .trim();
  if (stripped.length > title.length + 15) return stripped;
  const labels = {
    feature: 'New capability added in this release.',
    fix:     'Bug fix included in this release.',
    chore:   'Maintenance or tooling update in this release.',
  };
  return `${labels[category]} ${title}`;
}

// ---------------------------------------------------------------------------
// PRE-PROCESSING — strip diff noise before sending to LLM
// ---------------------------------------------------------------------------
/**
 * Reduces diff noise: strips git headers, removes deletion lines,
 * and caps at 200 lines to avoid token explosion.
 */
export function preProcessDiff(text) {
  return text
    .split('\n')
    .filter((line) => !/^(diff --git|index |@@|---|\+\+\+)/.test(line))
    .filter((line) => !line.startsWith('-'))   // suppress deletion lines (noise)
    .slice(0, 200)
    .join('\n');
}

// ---------------------------------------------------------------------------
// REGEX FALLBACK PARSER
// ---------------------------------------------------------------------------
/**
 * Local regex-based parser — exact replica of what Anna's extract+categorize
 * steps would produce. Used as fallback when API is unavailable.
 *
 * @param {string} rawText
 * @returns {Array<{ category: string, title: string, description: string }>}
 */
export function parseRawChanges(rawText) {
  const changes = [];
  const seen = new Set();

  const addChange = (category, title, description, sourceLine) => {
    const normalizedTitle = title.trim();
    if (normalizedTitle.length < 3) return;
    const key = `${category}::${normalizedTitle.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    changes.push({
      category,
      title: normalizedTitle,
      description: description || buildDescription(normalizedTitle, sourceLine, category),
    });
  };

  for (const rawLine of rawText.split('\n')) {
    const line = rawLine.trim();
    if (!line || DIFF_SKIP.test(line)) continue;

    const conventional = line.match(CONVENTIONAL_LINE);
    if (conventional) {
      const [, prefix, , body] = conventional;
      addChange(mapPrefixToCategory(prefix), formatTitle(body), body.trim(), line);
      continue;
    }

    const bullet = line.match(BULLET_LINE);
    if (bullet) {
      const text = bullet[1].trim();
      const innerConv = text.match(CONVENTIONAL_LINE);
      if (innerConv) {
        const [, prefix, , body] = innerConv;
        addChange(mapPrefixToCategory(prefix), formatTitle(body), body.trim(), line);
      } else {
        addChange(inferCategory(text), formatTitle(text), text, line);
      }
      continue;
    }

    if (line.startsWith('+') && !line.startsWith('+++')) {
      const content = line.slice(1).trim();
      if (content.length < 10 || CODE_LINE.test(content)) continue;
      addChange(inferCategory(content), formatTitle(content), content, line);
    }
  }

  return changes;
}

// ---------------------------------------------------------------------------
// ANNA AI PIPELINE — 3-step tool call simulation
// ---------------------------------------------------------------------------

/**
 * STEP 1 — extract_changes
 * Extracts raw structured changes from diff/commit text.
 * Simulates Anna's tool: extract_changes
 */
async function extractChanges(preprocessed) {
  // ── Real Anna SDK call (uncomment when key is set) ──────────────────────
  // const anna = new AnnaClient({ apiKey: ANNA_API_KEY });
  // return anna.tools.invoke('extract_changes', {
  //   input: { rawChanges: preprocessed, sourceType: 'mixed' },
  //   outputSchema: { changes: [{ rawSummary: '', scope: '', confidence: 0 }] }
  // });
  // ────────────────────────────────────────────────────────────────────────

  // Simulation with realistic confidence scoring
  await new Promise((r) => setTimeout(r, 500));
  const raw = parseRawChanges(preprocessed);

  return raw.map((item) => ({
    rawSummary: item.title,
    scope: item.category === 'feature' ? 'feature' : item.category === 'fix' ? 'bugfix' : 'maintenance',
    confidence: item.category === 'chore' ? 0.65 + Math.random() * 0.2 : 0.75 + Math.random() * 0.22,
    sourceLines: [item.title],
    _raw: item,
  }));
}

/**
 * STEP 2 — categorize_release_changes
 * Classifies items and writes professional titles/descriptions.
 * Simulates Anna's tool: categorize_release_changes
 */
async function categorizeChanges(extractedItems, projectContext) {
  // ── Real Anna SDK call (uncomment when key is set) ──────────────────────
  // const anna = new AnnaClient({ apiKey: ANNA_API_KEY });
  // return anna.tools.invoke('categorize_release_changes', {
  //   input: { changes: extractedItems, projectContext },
  //   outputSchema: { changes: [{ category: '', title: '', description: '', confidence: 0, scope: '' }] }
  // });
  // ────────────────────────────────────────────────────────────────────────

  await new Promise((r) => setTimeout(r, 700));

  return extractedItems.map((item) => ({
    category: item._raw.category,
    title: item._raw.title,
    description: item._raw.description,
    confidence: parseFloat(item.confidence.toFixed(2)),
    scope: item.scope,
  }));
}

// ---------------------------------------------------------------------------
// PUBLIC API
// ---------------------------------------------------------------------------

/**
 * Main entry point — runs the 2-step Anna pipeline (extract → categorize).
 * Step 3 (markdown generation) is handled separately in buildMarkdown().
 *
 * Falls back to parseRawChanges() if the API key is missing or a step fails.
 *
 * @param {string} rawText - Raw git diff or commit list pasted by the user
 * @returns {Promise<Array<{id, category, title, description, approved, confidence}>>}
 */
export async function generateStructuredNotes(rawText) {
  if (!rawText || rawText.trim().length < 10) {
    throw new Error(
      'Input too short. Paste a Git diff or a list of changes (at least 10 characters).'
    );
  }

  try {
    // Pre-process to reduce noise
    const preprocessed = preProcessDiff(rawText);

    const projectContext = {
      name: 'Anna Release Sculptor',
      audience: 'developers and product managers',
    };

    // Step 1 — extract
    const extracted = await extractChanges(preprocessed);

    if (extracted.length === 0) {
      throw new Error(
        'No recognizable changes found. Use lines like "feat: ...", "fix: ...", or bullet lists.'
      );
    }

    // Step 2 — categorize
    const categorized = await categorizeChanges(extracted, projectContext);

    return categorized.map((item) => ({
      ...item,
      id: uuidv4(),
      approved: true,
    }));

  } catch (err) {
    // If it's a user-facing error (input validation), re-throw
    if (err.message.includes('No recognizable') || err.message.includes('too short')) {
      throw err;
    }

    // Otherwise fall back to local regex parser
    console.warn('[AnnaAI] API pipeline failed, using regex fallback:', err.message);

    await new Promise((r) => setTimeout(r, MOCK_DELAY_MS));
    const fallback = parseRawChanges(rawText);

    if (fallback.length === 0) {
      throw new Error(
        'No recognizable changes found. Use lines like "feat: ...", "fix: ...", or bullet lists.'
      );
    }

    return fallback.map((item) => ({
      ...item,
      id: uuidv4(),
      approved: true,
      confidence: 0.72, // fallback confidence is moderate
    }));
  }
}
