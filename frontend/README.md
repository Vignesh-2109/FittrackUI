# FitTrack AI — Frontend

Next.js 14 (App Router) + TypeScript + Tailwind CSS. See root [`README.md`](../README.md) and [`FitTrack_PRD.md`](../FitTrack_PRD.md).

## Stack

- Next.js 14 App Router
- TypeScript (`strict: true`)
- Tailwind CSS 3.x
- Sonner (toasts) + Lucide React (icons)

## Folder structure

- `app/` — routes and layouts (`(auth)`, `(app)` route groups arrive in later phases)
- `components/` — shared UI (per Cursor rules: primitives under `components/ui/`)
- `lib/` — `api.ts` fetch wrapper, auth helpers (Phase 3), utilities
- `types/` — shared TypeScript types for API payloads

## Adding a page

Create a file under `app/`, e.g. `app/(app)/profiles/page.tsx`. Prefer server components for data loading; use `"use client"` only when you need browser-only APIs or local state.

The `(app)` group includes a segment **`error.tsx`** (error boundary) and **`loading.tsx`** (suspense fallback). Per-profile email reminder settings live at **`/profiles/[profileId]/settings`** (Phase 10).

## UI system

- **Tokens** — `app/globals.css` + `tailwind.config.ts` (`ink`, `accent`, `danger`, card shadows, shimmer skeleton).
- **Toasts** — [Sonner](https://github.com/emilkowalski/sonner) via `components/providers/ToastHost.tsx` (mounted from `app/layout.tsx`).
- **Icons** — [Lucide](https://lucide.dev/) for navigation, empty states, and primary actions.
- **Primitives** — `components/ui/` (`Card`, `Skeleton`, `Alert`), `components/layout/PageHeader.tsx`, `components/nav/AppNavLink.tsx`, `lib/field-styles.ts` for shared field chrome.

## How AI data reaches the UI

AI runs only on the backend. The frontend calls REST endpoints through `lib/api.ts` (and future typed helpers). Responses are JSON (strict contracts in PRD Section 6); components receive typed props — never render raw model text.
