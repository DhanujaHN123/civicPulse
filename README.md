# CivicPulse

CivicPulse is a citizen infrastructure reporting prototype. This repository currently contains the Member 2 backend and integration foundation: a TypeScript API, Supabase schema, shared complaint types, ticket IDs, duplicate merging, and a classification endpoint ready to call Member 3's AI module.

## Requirements

- Node.js 20 or newer
- A Supabase project

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from Supabase project settings. Keep the service role key on the server; never prefix it with `NEXT_PUBLIC_` or commit `.env`.
3. In the Supabase SQL Editor, run [`backend/sql/schema.sql`](backend/sql/schema.sql). It creates the complaints table, ticket sequence, atomic upvote function, and three demo rows.
4. Start the API with `npm run dev`. It listens on `http://localhost:4000`.

## API

All request and response bodies are JSON.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/complaints` | List complaints, newest first |
| POST | `/api/complaints` | Create complaint or merge a matching complaint within 50 m |
| PATCH | `/api/complaints/:id` | Update status and optional resolution photo URL |
| POST | `/api/categorize` | Classify `{ "description": "..." }` via Member 3 module; keyword fallback if unavailable |

`POST /api/complaints` expects `title`, `description`, `category`, `severity`, `lat`, `lng`, and `image_url`. A successful new insert returns `201`; if the report is a duplicate, it increments the existing complaint's `upvotes` atomically and returns that complaint with `200`.

`PATCH /api/complaints/:id` expects `{ "status": "In Progress" }` or `{ "status": "Resolved", "resolution_image_url": "https://..." }`. Resolution requires an after-photo URL.

## Shared contracts

- Types: [`backend/lib/types.ts`](backend/lib/types.ts)
- Duplicate proximity helper: [`backend/lib/duplicates.ts`](backend/lib/duplicates.ts)
- Supabase server client: [`backend/lib/supabase.ts`](backend/lib/supabase.ts)

The API is configured by `PORT` (default `4000`) and `FRONTEND_ORIGIN` (comma-separated origins, default open for local integration). Deployment should set a specific frontend origin and the server-only Supabase service role key.

## Frontend and AI integration

The Member 1 UI is in `frontend/`; Member 3's classifier and Haversine duplicate checker are in `ai-service/`. The backend imports `categorize()` and `checkDuplicate()` from that AI service. It also supports the frontend's upvote PATCH action.

1. Copy `frontend/.env.local.example` to `frontend/.env.local`.
2. Set the Cloudinary cloud name and an **unsigned upload preset** in that file. The upload preset is public by design; do not put Cloudinary API secrets in frontend variables.
3. In a second terminal, run `npm --prefix frontend install`, then `npm run dev:frontend` from the repository root. The frontend runs on `http://localhost:3000` and calls the backend at `http://localhost:4000`.
4. Keep `npm run dev` running in another terminal for the backend. `GEMINI_API_KEY` in the root `.env` enables Gemini categorization; without it, the M3 keyword fallback still returns a result.

The frontend source references M4's media interface. This repository now provides a Cloudinary implementation at `media/upload.ts`; it needs the unsigned preset above before report-photo uploads can work.
