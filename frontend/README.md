# Engish — React frontend (sketchbook theme)

React 18 + Vite port of the vanilla Engish frontend, with a hand-drawn notebook look.
Same backend API, same behaviour (drafts, in-flight message recovery, background job polling, SSE notifications).

## Run

```bash
npm install
npm run dev        # http://localhost:5173 — /api is proxied to Spring Boot on :8080
```


## Layout

```
src/
  lib/          api.js (service layer), auth.jsx (context + route guard helpers),
                notifications.js (SSE + polling store), constants.js, useLoad.js
  components/   Layout (top bar), Notifications (bell + toasts), ProgressCard, ui.jsx (shared bits + SVG doodles)
  pages/        Library, Setup, Chat, Results, Compare, History, Auth
  styles.css    the whole theme; tokens at the top
```
