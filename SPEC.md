# SPEC (approved)

1. Purpose: a bilingual portfolio / company / course site. Demo for a portfolio, labeled demo content only.
2. Main action: request an appointment. Secondary: WhatsApp message and contact/apply.
3. Visitors: mix of phone and desktop. English default, Arabic RTL supported.
4. Users and roles: visitors need no login. The owner logs in to an admin area. Customer accounts are not in v1; the schema leaves room for them.
5. Features: appointment requests saved in a database with a booking calendar (open slots); a catalog of courses and projects with search and filters; an owner admin dashboard (edit content, view and update requests); a blog; email notifications; multilingual content.
6. Money: demo prices shown in USD, labeled as demo.
7. Look: a style switcher with three presets (Fresh, Bold, Playful), each with light and dark variants; balanced animation; text wordmark "Masar / مسار".
8. Request flow: item, then slot, then details, then "request received". The site never says "confirmed" because a form was saved. Staff change the status (new, contacted, confirmed, cancelled).
9. Tech: see README. Budget: $0 on free tiers. Hosting: Cloudflare Pages for the frontend.
10. Contact channels (WhatsApp, email, phone): not configured. The WhatsApp button is disabled with a demo notice until a number is set in settings.
11. No sensitive data, no analytics, no payments.
12. Data retention: appointment requests are deleted after 180 days unless the owner keeps them. A way to erase one person's request data on request is provided.

See docs/architecture-and-schema.md for the data model and permissions.
