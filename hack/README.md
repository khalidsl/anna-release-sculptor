# ✦ Release Note Sculptor — Anna AI Hackathon

> A **Context-Aware Release Note Sculptor** built with React + Mocked Anna AI Tool-Calling.
> **No chatbot. Pure developer workspace.**

---

## 📁 Project Structure

```
src/
├── main.jsx                        # React entry point
├── App.jsx                         # Root layout (Header + MainWorkspace)
│
├── hooks/
│   └── useReleaseWorkflow.js       # ★ Core: useReducer state machine for the full lifecycle
│
├── services/
│   └── annaAiService.js            # ★ INTEGRATION BOUNDARY — mock Anna AI calls live here
│
├── components/
│   ├── Header/
│   │   ├── Header.jsx              # App header / branding
│   │   └── Header.css
│   │
│   ├── MainWorkspace/
│   │   ├── MainWorkspace.jsx       # Orchestrator: reads hook state, renders panels
│   │   └── MainWorkspace.css       # Two-column layout + pipeline status bar
│   │
│   ├── InputPanel/
│   │   ├── InputPanel.jsx          # Textarea + Analyze button + error display
│   │   └── InputPanel.css
│   │
│   ├── ReviewBoard/
│   │   ├── ReviewBoard.jsx         # Kanban columns (Features / Fixes / Chores)
│   │   └── ReviewBoard.css
│   │
│   ├── NoteCard/
│   │   ├── NoteCard.jsx            # ★ Editable card with Approve/Reject toggle
│   │   └── NoteCard.css
│   │
│   ├── OutputPanel/
│   │   ├── OutputPanel.jsx         # Final markdown output + copy button
│   │   └── OutputPanel.css
│   │
│   └── EmptyState/
│       ├── EmptyState.jsx          # Right-panel placeholder + tool-call simulator
│       └── EmptyState.css
│
└── styles/
    └── global.css                  # ★ Design tokens (CSS vars) + global resets + button system
```

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev
```

---

## 🔄 Data Lifecycle

```
[idle]  →  User pastes diff, clicks "Analyze"
   ↓
[processing]  →  generateStructuredNotes() called (mocked async)
   ↓
[reviewing]   →  Structured cards rendered in Kanban columns
                 User can: edit title/description inline, approve/reject cards
   ↓
[complete]    →  "Generate Final Markdown" → OutputPanel renders final CHANGELOG
```

State is managed by `useReducer` in `useReleaseWorkflow.js`. All transitions are pure and predictable.

---

## 🔌 Connecting the Real Anna API

**Only one file needs to change: `src/services/annaAiService.js`**

```js
// BEFORE (mock)
await new Promise(resolve => setTimeout(resolve, 2200));
return MOCK_STRUCTURED_DATA.map(item => ({ ...item, id: uuidv4(), approved: true }));

// AFTER (real Anna integration)
import { AnnaClient } from '@anna/sdk';
const anna = new AnnaClient({ apiKey: import.meta.env.VITE_ANNA_API_KEY });

const result = await anna.tools.invoke('categorize_release_changes', {
  input: { rawChanges: rawText },
  outputSchema: RELEASE_NOTE_SCHEMA,
});
return result.data.changes.map(item => ({ ...item, id: crypto.randomUUID(), approved: true }));
```

Add `VITE_ANNA_API_KEY=your_key_here` to a `.env` file.

---

## ✨ Key Features

| Feature | Implementation |
|---|---|
| No chatbot UI | Professional workspace layout with two panels |
| Human-in-the-Loop | Per-card Approve/Reject toggle, bulk actions |
| Inline editing | Click any card title or description to edit in place |
| State machine | `useReducer` with named actions — all transitions are explicit |
| Integration boundary | Single `annaAiService.js` file to swap mock → real API |
| Accessible | `aria-label`, `aria-pressed`, `aria-live`, `aria-current`, focus styles |
