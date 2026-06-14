# ArbiSuits — Frontend

React 19 + TypeScript SPA built with Vite. Talks to the FastAPI backend (`../backend`).

## Prerequisites

- Node.js 20.19+ or 22.12+ (Vite 8 requirement)
- Backend running on `http://127.0.0.1:8000` for analysis to work

## Setup & run

```bash
cd frontend
npm install
npm run dev          # dev server at http://localhost:5173
```

In dev, `vite.config.ts` proxies `/analyseTicker` to the backend, so start the backend first.

## Scripts

| Command | Does |
|---------|------|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Type-check + bundle to `dist/` |
| `npm run preview` | Serve the built `dist/` |
| `npm run lint` | Run ESLint |

## Structure

- `main.tsx` — entry, imports `index.css`
- `App.tsx` — root component, state, API calls
- `index.css` — base styles (fonts, body); `App.css` — everything else
- `components/`, `utils/`, `assets/`
