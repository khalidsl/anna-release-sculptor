# Release Note Sculptor

> A human-in-the-loop developer workspace for turning raw changes into a reviewed Markdown changelog. Hackathon prototype built with React and Vite.

## The workflow

```mermaid
flowchart LR
    A[Git diff / change list] --> B[Preprocess and extract]
    B --> C[Categorize changes]
    C --> D[Human review]
    D --> E[Markdown changelog]
```

- Paste a Git diff, conventional-commit-style lines or a list of changes.
- Review structured Features, Fixes and Chores cards.
- Edit titles and descriptions, choose which entries to approve, and generate the final Markdown.
- Set the release version and date; copy the output into your release workflow.

## Example input

```text
feat: Add CSV export to the reporting dashboard
fix: Handle empty search results
chore: Update dependencies
```

The app organizes the input into categorized release notes for review. The user can modify or reject entries before producing the changelog.

## Quick start

```bash
cd hack
npm ci
npm run dev
```

To build and preview a production bundle:

```bash
npm run build
npm run preview
```

No API key is required for the current local prototype. The Anna tool-call stages are simulated in JavaScript; the service includes a local parsing fallback. A real AI provider integration would require a backend and verified API access, not a browser-exposed credential.

## Implementation

| Component | Role |
| --- | --- |
| React + Vite | Interactive browser workspace |
| `hack/src/hooks/useReleaseWorkflow.js` | Reducer-based workflow and Markdown generation |
| `hack/src/services/annaAiService.js` | Preprocessing, extraction, categorization and parsing fallback |
| `hack/src/components/` | Input, review, cards and output interface |

[Detailed implementation and structure](hack/README.md)

## En français

Prototype de hackathon : transformer des changements logiciels en notes de version structurées, les valider manuellement, puis exporter un changelog Markdown. Le traitement actuel simule les appels de l'outil Anna et fonctionne localement.
