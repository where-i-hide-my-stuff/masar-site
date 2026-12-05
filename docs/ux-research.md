# UX research (Phase 1)

Sources: search results seen (not every page opened in full): booking-form guides (Zoho Academy, Jotform, SchedulingKit, fomr.io, Appy Pie, Zocdoc), Arabic/RTL UX articles (UX Collective, freeCodeCamp, Spotify Engineering, Wikimedia Codex, Material Design bidirectionality, Exadel). UI/UX Pro Max searches were also run. A product search for "portfolio education" with the RTL filter returned no match (not verified).

## Findings

- Keep the booking form short (name, contact, item, slot, optional note). Use one full-name field and a specific button label, not "Submit".
- Flow order: item, then time, then details, then confirmation.
- Errors: a focusable error summary at the top plus inline messages; keep the user's input after a failed submit; validate on leaving a field.
- Arabic RTL: mirror layout, text and directional icons; do not flip symmetrical icons (search, user); use one numeral system everywhere; label languages in their own script (no flags); test every form on mobile in Arabic.

## Personas

1. Rana, 22, student, phone, Arabic: wants to understand a course and book an intro call.
2. Karim, 34, hiring manager, desktop, English: judges the portfolio, filters by type, sends a request in two minutes.
3. Mrs. Salma, 45, parent, phone, Arabic first: cautious about sharing details, needs clear "request received" wording and an alternative contact.
4. Owner (admin, desktop): adds items, reads requests, updates statuses, publishes posts, quickly and without help.

## Journeys and unhappy paths

1. Find and book: home, list/search, detail, request (item prefilled), pick slot, details, "request received".
   Unhappy: no slots; slot taken meanwhile; validation errors; double-click/duplicate submit; offline or slow network; server down (show alternative contact).
2. Browse the catalog: zero results; very long Arabic titles; missing image; Arabic and English search normalization.
3. Switch language or theme: keep scroll and place; mirror correctly, icons included.
4. Owner reads and updates requests: session expiry (return to the page without losing unsaved work); permission denied; two edits at once (warn on stale save); empty states.
5. Owner edits content: upload failures; long Arabic text and emoji must not break layouts.
