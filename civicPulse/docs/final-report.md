# CivicPulse — project report

**Evidence status:** This report consolidates the supplied project brief and the repository implementation. The supplied materials do not include raw interview records, usability sessions, a Figma link, or a deployment URL. Research findings and test metrics are therefore presented as planned or unverified, not as completed results.

## 1. Project summary

CivicPulse is a web prototype for reporting local infrastructure issues, viewing complaint locations and statuses, and tracking a ticket through resolution. The intended flow combines a report photo, browser location, a short description, AI-assisted category/severity, a public complaint record, and optional resolution-photo evidence.

## 2. Problem and intended users

Residents may be unsure which channel or department handles a road, sanitation, water, or electricity issue. Authorities may receive incomplete or duplicate reports through separate channels. CivicPulse explores a shared intake and tracking experience for residents, municipal staff, and community volunteers.

**Problem statement:** How might we help residents submit a clear, location-aware infrastructure report quickly and let residents and authorities track its status?

## 3. Research status

The project brief proposes interviews with 10 citizens and 2 authorities, contextual observation, a diary study, and competitor review. It includes example findings such as uncertainty about department ownership, lack of acknowledgment, and duplicate reports. No source notes were included in the repository or supplied materials, so counts and quotes remain hypotheses until verified. See [`docs/research/interview-notes.md`](research/interview-notes.md) and [`docs/research/personas.md`](research/personas.md).

## 4. Design response

The concept prioritizes photo and location capture, a short description, automatic category/severity assistance, a public map/list, ticket details, status history, upvotes for duplicate clustering, and a resolution photo. Screen descriptions and mobile/accessibility considerations are in [`docs/design/wireframes.md`](design/wireframes.md). A Figma URL has not been supplied.

## 5. Prototype and Member 4 contribution

The repository contains a Next.js frontend, Express API, Supabase schema, AI classifier/fallback, and complaint duplicate logic. Member 4's contribution in this checkout includes:

- Browser-side JPEG compression with an 800 px maximum edge and a 200 KB target, followed by unsigned Cloudinary upload.
- A shareable QR code on complaint detail pages.
- Interview, persona, wireframe, and usability documentation templates that distinguish planned research from observed evidence.

Cloudinary needs a cloud name and unsigned upload preset in `frontend/.env.local`. The media flow is client-side and can be used for both initial and resolution photos.

## 6. Validation plan and status

The planned usability tasks cover reporting a pothole, locating a complaint status, filtering resolved sanitation complaints, and (for an authority/proxy) resolving a complaint with photo proof. Planned measures are task success, time, errors, SUS, and qualitative observations. **No sessions or measurements were supplied; results are pending.** Use [`docs/research/usability-test-plan.md`](research/usability-test-plan.md) to run and record them.

## 7. Innovation claims and limits

The concept combines photo/location-led reporting, AI-assisted triage, geo-proximity duplicate handling, a public status view, and resolution-photo evidence. These are design goals for this prototype, not independently validated claims of novelty or municipal effectiveness. The local authority passcode in the demo UI is client-side only and is not production authentication.

## 8. Next steps

1. Run the interviews and usability sessions; replace hypotheses with traceable findings.
2. Add the actual Figma link and deployed URL.
3. Configure Cloudinary and Supabase credentials locally; never commit secrets.
4. Review authority authentication, moderation, consent, image retention, and privacy before any public deployment.
5. Fix issues found in testing, then rehearse the three-minute demo using actual app behavior and measured results.

## 9. Reflection prompts

- Which design-thinking stage took the most effort, and what evidence supports that?
- What did participants say or do that changed the design?
- Which feature was deferred, and what constraint drove that decision?
- What would be built with two more weeks, based on observed needs?
- What policy, staffing, security, and integration changes would a real municipality require?
