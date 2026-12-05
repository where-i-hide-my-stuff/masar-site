# Decisions

1. Owner-only login in v1; customer accounts may come later (schema leaves room).
2. No brand colors or logo were provided, so the brand is a text wordmark "Masar / مسار" (demo name, can be renamed).
3. Contact numbers are "not configured" by default.
4. No analytics, no payments, no sensitive data.
5. Auth uses a tested library or service, never homemade crypto. The library is chosen in Phase 5.
6. Backend: Node/Hono API on Cloudflare Workers + Neon Postgres + Resend (approved). Test login CPU cost on the free plan first; fallback is a small Node host (not yet researched).
7. Demo images live in the repo for now. Owner uploads only after a free storage option is verified (not researched yet).
8. Retention: 180 days for appointment requests.
9. Type: Cairo (headings) + IBM Plex Sans Arabic (body). Latin coverage of Plex Sans Arabic is unverified; Cairo is the fallback.
10. Style presets: Fresh (default), Bold, Playful, all in the switcher. Dark mode is a visitor toggle, never the default.
11. Numerals: Western digits (0-9) with Arabic text (proposed in research; confirm in Phase 3/4 review).

## Open items

- Re-verify all free-tier limits before launch.
- Image storage for owner uploads.
- Resend needs a verified domain on the free plan; no domain is bought without approval. Email can stay "not configured".
