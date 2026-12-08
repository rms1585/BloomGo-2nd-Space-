# BloomGo Workspace

An internal AI workspace for BloomGo (lithium batteries for auto rickshaws in Bangladesh), built with React and Vite.

- **New chat**: an assistant for questions about batteries, garages, drivers, sales and service. Answers can be saved as Docs.
- **Artifacts**: a library of Docs, Slides, Sheets (with formulas) and Data dashboards. Create new ones from a prompt, edit them, or ask the AI to revise them.
- **Visualization**: describe what you want to see on the left. By default a live 3D battery hub plays on the right (Three.js): rickshaws pull into swap bays to swap or buy packs, trucks restock, with KPI cards, a hub panel, battery tracking and bay status. Asking about places switches to the animated Bangladesh map. Either can be saved as a .webm video.

All data is sample data, stored in the browser (localStorage) until the BloomGo app is connected.

## Run locally

```bash
npm install
npm run dev
```

## Build

- `npm run build` builds the static site into `dist/` (deployed to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`).
- `npm run build:single` builds one self-contained `dist-single/index.html`.

To turn on GitHub Pages: repository **Settings → Pages → Source: GitHub Actions**.

## AI

The app never contains an API key. It picks the first AI source available:

1. **Claude Artifact runtime**: when the single-file build is published as a Claude Artifact, it uses the artifact's built-in AI.
2. **Your backend**: set `VITE_AI_ENDPOINT` (see `.env.example`, or a repository variable for the Pages build). The app sends
   `POST { system, messages: [{ role, content }], json: boolean }` and expects `{ text }` back. The backend holds the key.
3. **Demo mode**: built-in sample answers, starter templates and map stories, so every screen works without AI.

## Code map

- `src/App.jsx`: layout, left nav, hash routing (`#chat`, `#artifacts`, `#visualize`).
- `src/views/Chat.jsx`, `src/views/Artifacts.jsx`, `src/views/artifacts/*`, `src/views/Visualization.jsx`: the three screens.
- `src/viz/hub/*`: 3D hub scene (models, simulation, demo scenarios); `src/views/HubOverlay.jsx`: its overlay panels.
- `src/viz/engine.js`, `src/viz/data.js`: canvas map animation, places and demo stories.
- `src/lib/ai.js`: AI provider layer. `src/lib/store.jsx`: local data store. `src/lib/markdown.js`, `src/lib/sheet.js`: helpers.
- Styles: colour and type tokens come from the BloomGo Figma file (page "Style"), defined as CSS variables at the top of `src/styles.css`. Primary `#FF7729`, slate greys, functional colours; Public Sans (Hind Siliguri as the Bangla fallback).
