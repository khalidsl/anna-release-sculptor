/**
 * @file annaAiService.js
 * @description Mocked Anna Platform AI service layer.
 *
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  INTEGRATION BOUNDARY — MODIFY THIS FILE TO CONNECT ANNA API    ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * MOCK BEHAVIOUR (until Anna is connected):
 *   Parses the user's pasted text locally (conventional commits, bullet lists,
 *   git diff lines) and returns structured cards — different input → different output.
 *
 * REAL ANNA INTEGRATION — replace `generateStructuredNotes` body with:
 *
 *   import { AnnaClient } from '@anna/sdk';
 *   const anna = new AnnaClient({ apiKey: import.meta.env.VITE_ANNA_API_KEY });
 *   const result = await anna.tools.invoke('categorize_release_changes', {
 *     input: { rawChanges: rawText },
 *     outputSchema: RELEASE_NOTE_SCHEMA,
 *   });
 *   return result.data.changes.map(item => ({
 *     ...item, id: crypto.randomUUID(), approved: true,
 *   }));
 */

import { v4 as uuidv4 } from 'uuid';

const MOCK_RESPONSE_DELAY_MS = 1800;

// Conventional-commit prefix → category
const PREFIX_CATEGORY = {
  feat: 'feature',
  feature: 'feature',
  add: 'feature',
  new: 'feature',
  fix: 'fix',
  bug: 'fix',
  hotfix: 'fix',
  patch: 'fix',
  chore: 'chore',
  docs: 'chore',
  refactor: 'chore',
  test: 'chore',
  ci: 'chore',
  build: 'chore',
  style: 'chore',
  perf: 'chore',
  deps: 'chore',
  upgrade: 'chore',
};

const CONVENTIONAL_LINE =
  /^(?:[-*•]\s*)?(feat|feature|fix|bug|hotfix|patch|chore|docs|refactor|test|ci|build|style|perf|deps|upgrade|add|new)(\([^)]+\))?!?\s*:\s*(.+)$/i;

const BULLET_LINE = /^[-*•]\s+(.+)$/;
const DIFF_SKIP =
  /^(diff --git|index |@@|--- |\+\+\+ |\\ No newline|---$|\+\+\+$)/;
const CODE_LINE =
  /^(import |export |const |let |var |function |class |return |if |else |for |while |\/\/|\/\*|\}|{|\)|\(;)/;

/**
 * Infer category from free text when no conventional prefix is present.
 */
function inferCategory(text) {
  const lower = text.toLowerCase();
  if (/\b(feat|feature|add(?:ed|s)?|new|implement|introduce|support)\b/.test(lower)) {
    return 'feature';
  }
  if (/\b(fix|bug|hotfix|patch|resolve[sd]?|correct(?:ed|s)?|repair)\b/.test(lower)) {
    return 'fix';
  }
  return 'chore';
}

function mapPrefixToCategory(prefix) {
  return PREFIX_CATEGORY[prefix.toLowerCase()] || 'chore';
}

/** Turn a raw line into a readable card title. */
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

  if (stripped.length > title.length + 15) {
    return stripped;
  }

  const labels = {
    feature: 'New capability added in this release.',
    fix: 'Bug fix included in this release.',
    chore: 'Maintenance or tooling update in this release.',
  };

  return `${labels[category]} ${title}`;
}

/**
 * Extract structured change items from raw git diff or change-list text.
 * Simulates what Anna's `categorize_release_changes` tool would return.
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
      const category = mapPrefixToCategory(prefix);
      const title = formatTitle(body);
      addChange(category, title, body.trim(), line);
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
        const category = inferCategory(text);
        addChange(category, formatTitle(text), text, line);
      }
      continue;
    }

    // Meaningful added lines in a git diff (skip pure code)
    if (line.startsWith('+') && !line.startsWith('+++')) {
      const content = line.slice(1).trim();
      if (content.length < 10 || CODE_LINE.test(content)) continue;
      const category = inferCategory(content);
      addChange(category, formatTitle(content), content, line);
    }
  }

  return changes;
}

/**
 * Parses raw change text and returns structured release note items.
 *
 * @param {string} rawText
 * @returns {Promise<Array<{id: string, category: string, title: string, description: string, approved: boolean}>>}
 */
export async function generateStructuredNotes(rawText) {
  if (!rawText || rawText.trim().length < 10) {
    throw new Error(
      'Input too short. Paste a Git diff or a list of changes (at least 10 characters).'
    );
  }

  // Simulate Anna API latency
  await new Promise((resolve) => setTimeout(resolve, MOCK_RESPONSE_DELAY_MS));

  const parsed = parseRawChanges(rawText);

  if (parsed.length === 0) {
    throw new Error(
      'No recognizable changes found. Use lines like "feat: ...", "fix: ...", "chore: ...", or bullet lists.'
    );
  }

  return parsed.map((item) => ({
    ...item,
    id: uuidv4(),
    approved: true,
  }));
}
