# CivicPulse Frontend (`frontend/` — Member 1)

Owned by **Member 1 (Frontend & UX Lead)**. Follows the shared contracts in `backend/lib/types.ts` and `media/upload.ts`.

## Files Delivered

- `frontend/app/layout.tsx` — Root shell, typography, sticky navigation bar
- `frontend/app/globals.css` — Tailwind v4 + Leaflet CSS
- `frontend/app/page.tsx` — Public Leaflet map + filterable complaint list + mobile thumb-zone CTA
- `frontend/app/report/page.tsx` — 30-second reporting page
- `frontend/app/complaint/[id]/page.tsx` — Detail view with timeline, before/after resolution photos, upvotes, and `admin123` authority toggle
- `frontend/components/MapView.tsx` — Interactive Leaflet map with Red / Yellow / Green pins
- `frontend/components/ReportForm.tsx` — Photo compression upload, GPS geolocation, live debounced AI category & severity preview
- `frontend/components/ComplaintCard.tsx` — Accessible complaint card with zero-pill metadata
- `frontend/components/StatusBadge.tsx` — Semantic status & severity indicator
- `frontend/lib/api.ts` — API wrappers (`getComplaints`, `createComplaint`, `updateStatus`, `upvoteComplaint`, `categorizeText`)

## Git Push Workflow (Member 1)

```bash
git checkout -b feature/m1-frontend
git add frontend/
git commit -m "[M1] add map view, 30s report flow, complaint list, and detail page"
git push -u origin feature/m1-frontend
```
