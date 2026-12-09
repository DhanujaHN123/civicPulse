# Screen descriptions and wireframe notes

**Figma link:** not supplied yet. Add the team's view-only prototype URL here when available.

## Home — public map and complaint list

- Map is the main view, with pins colored by status and a visible status legend.
- A report action remains easy to reach on both desktop and mobile.
- Below or beside the map, show the same complaints as cards with category, severity, date, ticket ID, and status.
- Category and status filters apply to both map pins and cards; empty and loading states explain what is happening.
- Do not imply that records are verified by an authority unless the system has that evidence.

## Report form

1. Photo capture or file selection, with a preview and clear upload error.
2. Location capture, editable coordinates, and a clear fallback if permission is declined.
3. Short description with AI category/severity preview; retain user override if the classifier is uncertain.
4. Submit confirmation displays the ticket ID and link to the public complaint.

## Complaint detail

- Ticket ID, category, severity, location, description, and status timeline.
- Initial report photo; show resolution photo only when supplied.
- Upvote control communicates its effect and current count.
- Shareable public URL and QR code.
- Authority controls are visibly separate from the citizen view. A client-side demo passcode is not real access control and must not be used for production.

## Mobile behavior

- Single-column flow, touch targets at least 44 px, and map/list content that does not overflow horizontally.
- Keep the primary report action reachable without covering controls or content.
- Ask for camera/location permissions only when the person chooses those actions.

## Figma handoff checklist

- [ ] Add view-only Figma URL and version/date.
- [ ] Mark map pins, badges, and status colors with text labels for accessibility.
- [ ] Include loading, empty, permission-denied, upload-failed, and submitted states.
- [ ] Link each screen to the corresponding route in `frontend/app/`.
