# ✦ Release Note Sculptor — Anna AI Hackathon

> A **Context-Aware Release Note Sculptor** built with React + simulated Anna AI tool-calling.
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
[processing]  →  generateStructuredNotes() calls simulated extraction and categorization
   ↓
[reviewing]   →  Structured cards rendered in Kanban columns
                 User can: edit title/description inline, approve/reject cards
   ↓
[complete]    →  "Generate Final Markdown" → OutputPanel renders final CHANGELOG
```

State is managed by `useReducer` in `useReleaseWorkflow.js`. All transitions are pure and predictable.

---

## 🔌 AI integration boundary

The current `src/services/annaAiService.js` implements simulated tool calls, with a local regex parsing fallback. It does not call a real Anna API. A key is not required to start or use this prototype.

For a future real integration, use a backend endpoint to call the verified provider SDK and keep its credential on the server. Do **not** put a real API key in any `VITE_*` variable: Vite exposes those values to the delivered browser bundle. Never commit a local `.env` file.

---

## ✨ Key Features

| Feature | Implementation |
|---|---|
| No chatbot UI | Professional workspace layout with two panels |
| Human-in-the-Loop | Per-card Approve/Reject toggle, bulk actions |
| Inline editing | Click any card title or description to edit in place |
| State machine | `useReducer` with named actions — all transitions are explicit |
| Integration boundary | Simulated service with local parsing; a real integration needs a backend |
| Accessible | `aria-label`, `aria-pressed`, `aria-live`, `aria-current`, focus styles |
