# CivicPulse

CivicPulse is a citizen infrastructure issue reporting prototype. The complete demo runs locally with a working API, a seeded complaint map, report submission, image preview, status updates, upvotes, QR sharing, and keyword-based categorization. **Supabase, Gemini, and Cloudinary accounts are optional.**

## Requirements

- Node.js 20 or newer
- PowerShell on Windows (use `npm.cmd` if PowerShell blocks `npm.ps1`)

## Run the complete local demo

From the folder that contains this `README.md` and the root `package.json`:

1. Install the backend and frontend dependencies:

   ```powershell
   npm.cmd install
   npm.cmd --prefix frontend install
   ```

2. Start the backend in the first PowerShell window:

   ```powershell
   npm.cmd run dev
   ```

   The API reports its storage mode and listens at `http://localhost:4000`. Opening port 4000 shows an API information message; the web interface is on port 3000.

3. Start the frontend in a second PowerShell window opened at this same project folder:

   ```powershell
   npm.cmd run dev:frontend
   ```

4. Open [http://localhost:3000](http://localhost:3000).

No `.env` file, Supabase account, Gemini key, or Cloudinary key is needed for local mode. Local mode uses the sample records in `backend/data/seed-complaints.json`, then saves new reports in `backend/data/local-complaints.json`. The local records stay on this computer and are ignored by Git.

### Local demo features

- The map and list start with three sample complaints so the screen is populated immediately.
- Photo uploads are resized/compressed in the browser. Without Cloudinary configuration, the compressed image is saved with the local complaint record.
- Categorization uses the built-in keyword fallback. Add a Gemini key to enable Gemini classification.
- Complaint QR codes link to their detail pages.

## Optional services

### Supabase database

Local JSON storage is the default. To use Supabase instead:

1. Copy `.env.example` to `.env`.
2. Set `STORAGE_MODE=supabase`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` in the root `.env`.
3. Run [`backend/sql/schema.sql`](backend/sql/schema.sql) in the Supabase SQL Editor.
4. Restart the backend.

Keep the Supabase secret/service-role key server-side in `.env`. Never put it in a `NEXT_PUBLIC_` variable or commit it. For a first local demo, leave `STORAGE_MODE=local` and skip these steps.

### Gemini categorization

Set `GEMINI_API_KEY` in the root `.env`. Without it, the fallback classifier still responds so the reporting flow works offline from AI services.

### Cloudinary image hosting

Copy `frontend/.env.local.example` to `frontend/.env.local`, then set `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` and `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`. Configure an unsigned preset in Cloudinary. With these values, photos upload to Cloudinary; without them, local mode stores the compressed image in its local complaint data.

## API

The backend listens on port `4000`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Friendly backend status message |
| GET | `/api/health` | Health and selected storage mode |
| GET | `/api/complaints` | List complaints, newest first |
| POST | `/api/complaints` | Create a complaint or merge a same-category report within 50 m |
| PATCH | `/api/complaints/:id` | Change status, attach resolution photo, or upvote |
| POST | `/api/categorize` | Categorize a description using Gemini or keyword fallback |

`POST /api/complaints` expects `title`, `description`, `category`, `severity`, `lat`, `lng`, and `image_url`. Resolving a complaint requires `resolution_image_url`.

## Project contents

- `frontend/` — Next.js citizen UI, map, report form, complaint list/detail, and QR display.
- `backend/` — Express API and local/Supabase storage adapter.
- `ai-service/` — Gemini/keyword categorization and duplicate distance helper.
- `media/` — browser compression, Cloudinary/local image upload, and QR interface.
- `docs/` and `presentation/` — Member 4 research templates, wireframe notes, test plan, final report, and Session 13 presentation.

Research interview results and usability metrics are marked pending until real sessions are conducted.
