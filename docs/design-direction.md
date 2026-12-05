# Design direction (Phase 3)

Concept: "Masar / مسار" ("path", demo name). Signature element: the slot ribbon, a horizontal strip of notched, ticket-shaped time slots used in the hero, as a divider, and as the real slot picker.
Wordmark: text only, "Masar" and "مسار" side by side. Favicon: a rounded slot-shaped tab with the letter م.
Avoid: dark default, gradient washes, identical card grids, stock photos, tracked-out capitals.

## Presets (style switcher)

| Preset | Mood | Shape |
|---|---|---|
| Fresh (default) | calm, clean, sky blue | 12px radius, soft shadows |
| Bold | cream, ink, coral | 4px radius, 2px borders, hard offset shadows |
| Playful | lavender, violet, lime | 20px radius, pill buttons, bouncier easing |

Each has a light and a dark variant. Dark mode is a visitor toggle, never the default.

## Palettes (light)

- Fresh: bg #F4F8FB, surface #FFFFFF, text #0F1F2E, muted #475A6B, primary #0A5BA8, accent #F2A33A.
- Bold: bg #FBF5EA, surface #FFFFFF, text #1C1A17, muted #5A5448, primary #1C1A17, accent #FF6B3D.
- Playful: bg #F5F2FC, surface #FFFFFF, text #1D1A33, muted #54507A, primary #5B3FD6, accent #C8EB5A.

## Measured contrast (script; all key pairs of all six variants passed)

Light examples: Fresh text/bg 15.66, muted/bg 6.68, on-primary 6.83; Bold text/bg 16.00, muted/bg 6.92; Playful text/bg 15.22, muted/bg 6.77, on-primary 6.72. Across all six variants, text-pair ratios ranged from 5.94 to 17.36, and form field borders from 4.15 to 4.97 (3:1 needed).
Rule: accents fail 3:1 as standalone shapes on light backgrounds (amber 1.95, coral 2.61, lime 1.23), so accents are only fills that carry dark text. Focus rings and status icons use the primary color or text, never the accent alone.
This is a token-level check only; Phase 8 re-measures the real pages in every theme, admin area included.

## Type

Cairo (headings) + IBM Plex Sans Arabic (body, tables). Cairo is under the SIL Open Font License. Latin coverage of Plex Sans Arabic must be confirmed in Phase 6. Load 2 to 3 weights per family and subset for performance.
