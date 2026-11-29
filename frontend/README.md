# Engish — React frontend (sketchbook theme)

React 18 + Vite port of the vanilla Engish frontend, with a hand-drawn notebook look.
Same backend API, same behaviour (drafts, in-flight message recovery, background job polling, SSE notifications).

## Run

```bash
npm install
npm run dev        # http://localhost:5173 — /api is proxied to Spring Boot on :8080
```

## Ship with Spring Boot

This folder goes at `<repo>/frontend`, next to `backend/`.

1. In `backend/src/main/java/com/engish/auth/SecurityConfig.java`, allow the built assets:
   `.requestMatchers("/", "/index.html", "/assets/**", "/favicon.ico", "/error").permitAll()`
2. `npm run build` writes straight into `backend/src/main/resources/static/` (old index.html, css/ and js/ are removed).
3. `docker compose up --build` as usual.

Hash routing (`#/chat/123`) is kept, so Spring Boot needs no SPA fallback. Fonts are bundled and never inlined,
and there are no inline scripts or styles, so the existing strict CSP works unchanged.

## Layout

```
src/
  lib/          api.js (service layer), auth.jsx (context + route guard helpers),
                notifications.js (SSE + polling store), constants.js, useLoad.js
  components/   Layout (top bar), Notifications (bell + toasts), ProgressCard, ui.jsx (shared bits + SVG doodles)
  pages/        Library, Setup, Chat, Results, Compare, History, Auth
  styles.css    the whole theme; tokens at the top
```
