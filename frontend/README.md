# FitTrack AI — Frontend

Next.js 14 (App Router) + TypeScript + Tailwind CSS. See root [`README.md`](../README.md) and [`FitTrack_PRD.md`](../FitTrack_PRD.md).

## Stack

- Next.js 14 App Router
- TypeScript (`strict: true`)
- Tailwind CSS 3.x

## Folder structure

- `app/` — routes and layouts (`(auth)`, `(app)` route groups arrive in later phases)
- `components/` — shared UI (per Cursor rules: primitives under `components/ui/`)
- `lib/` — `api.ts` fetch wrapper, auth helpers (Phase 3), utilities
- `types/` — shared TypeScript types for API payloads

## Adding a page

Create a file under `app/`, e.g. `app/(app)/profiles/page.tsx`. Prefer server components for data loading; use `"use client"` only when you need browser-only APIs or local state.

## How AI data reaches the UI

AI runs only on the backend. The frontend calls REST endpoints through `lib/api.ts` (and future typed helpers). Responses are JSON (strict contracts in PRD Section 6); components receive typed props — never render raw model text.
