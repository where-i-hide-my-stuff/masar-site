# Architecture and schema (Phase 2, approved)

## Free-tier notes (from official pages as seen in search results; re-verify before launch)

- Neon free plan: 1 GB storage per project and 100 CU-hours of compute per month; scale-to-zero after 5 minutes of inactivity (cannot be disabled), so the first request after a quiet period is slow.
- Resend free plan: 100 emails a day and 3,000 a month; one verified domain.
- Cloudflare Workers free plan: 100,000 requests a day and 10 ms CPU per request. Auth workloads often use 10 to 20 ms, so password hashing may exceed the limit. UNTESTED RISK: test first in Phase 5. Fallback: a small Node host (not researched).

## Architecture decisions

1. Fact authority: Postgres, reached only through the API. The frontend never touches the database.
2. Writers: visitors can only create appointment requests through one validated, rate-limited endpoint; the owner writes through authenticated admin endpoints.
3. Public data is a read-only view of published items, posts and open slots.
4. The frontend owns no business rules; email delivery owns no request state (a failed email never loses a request).

## Sitemap

Routes: /en/... and /ar/... with hreflang; the root redirects to English.
Public: Home, Catalog, Item detail, Request an appointment, Blog, Blog post, About and Contact, Privacy, "What this site does not do", 404.
Admin (not indexed): Login, Dashboard, Items, Categories, Slots, Requests, Posts, Media, Settings, Audit log.

## Schema (Postgres)

All tables: uuid id, created_at, updated_at. Content tables use separate _en and _ar columns.

- users: the owner (login tables come from the chosen auth library).
- categories: slug (unique), name_en, name_ar, sort_order.
- items: slug (unique), kind (course|project), category_id, title/summary/body _en/_ar, price_usd (nullable, labeled demo), image_id, is_published, is_demo, deleted_at, search_text (normalized for Arabic and English search).
- media: storage_key, mime, size_bytes, width, height, alt_en, alt_ar.
- availability_slots: starts_at (unique), ends_at, is_open.
- appointment_requests: slot_id, item_id (nullable), name, email, phone (nullable), note (max 500), locale, status (new|contacted|confirmed|cancelled), idempotency_key (unique), consent_at, status_changed_at.
- posts: slug, title/excerpt/body _en/_ar, cover_media_id, is_published, published_at, deleted_at.
- site_settings: key and JSON value (contact email, phone, WhatsApp number; "not configured" by default).
- audit_log: actor_user_id, action, entity, entity_id, change summary. Append-only.

Constraints and indexes: a partial unique index so one slot can hold only one active request (new, contacted, confirmed); index on items(is_published, kind, category_id); trigram index on search_text; index on appointment_requests(status, created_at).

## ER diagram

```mermaid
erDiagram
  categories ||--o{ items : groups
  media ||--o{ items : "image of"
  media ||--o{ posts : "cover of"
  items ||--o{ appointment_requests : "asked about"
  availability_slots ||--o| appointment_requests : "booked by"
  users ||--o{ audit_log : performs
```

## API list

Public: list/detail for items, categories, posts; list open future slots; read public settings; create an appointment request (validated, rate-limited, honeypot, size limits, idempotency key).
Owner (login): create/edit/hide/soft-delete items, categories, posts, slots; upload media (type and size limits); list/filter requests; change a request's status; export requests to CSV; erase one person's request data; edit settings; read the audit log.

## Permission matrix

| Resource | Visitor | Owner |
|---|---|---|
| Published items, posts, categories | read | read, create, edit, hide, soft-delete |
| Unpublished items and posts | none | full |
| Open future slots | read | full |
| Appointment requests | create only | read, update status, export, erase |
| Media | read (published) | upload, delete |
| Settings | read public keys only | edit |
| Audit log | none | read only |

Every endpoint gets tests that try to break these rules (changed IDs, admin endpoints called as a visitor).

## Negative paths (to be tested)

1. Two people take the same slot: the unique index rejects the second; the user keeps their input and picks another slot.
2. Double submit or retry: the same idempotency key returns the existing request.
3. Email fails or hits the daily cap: the request is already saved; a dashboard badge shows new requests; the email retries.
4. Database waking from sleep: loading state and one retry before showing an error.
5. Owner saves stale data: refused with a "changed since you opened it" message.
