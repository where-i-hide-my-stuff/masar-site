import { Hono } from "hono";
import { z } from "zod";
import type { Deps, Env } from "../types.ts";
import { ApiError } from "../lib/errors.ts";
import { escapeLike, normalizeSearch } from "../lib/normalize.ts";
import { camelize, isUuid, parseQuery } from "../util.ts";
import { listQuery } from "../schemas.ts";

const ITEM_LIST_COLS = `i.id, i.slug, i.kind, i.category_id, c.slug AS category_slug, i.title_en, i.title_ar, i.summary_en, i.summary_ar,
  i.price_usd, i.image_id, i.is_demo, i.updated_at`;

export function publicRoutes(deps: Deps) {
  const { pool } = deps;
  const r = new Hono<Env>();

  r.get("/categories", async (c) => {
    const { rows } = await pool.query(
      `SELECT c.id, c.slug, c.name_en, c.name_ar, c.sort_order,
              (SELECT count(*)::int FROM items i WHERE i.category_id = c.id AND i.is_published AND i.deleted_at IS NULL) AS item_count
       FROM categories c ORDER BY c.sort_order, c.slug`,
    );
    return c.json({ categories: rows.map((x) => camelize(x)) });
  });

  const itemsQuery = listQuery.extend({
    kind: z.enum(["course", "project"]).optional(),
    category: z.string().max(80).optional(),
    q: z.string().max(100).optional(),
  });

  r.get("/items", async (c) => {
    const q = parseQuery(c, itemsQuery);
    const params: unknown[] = [];
    const where = ["i.is_published", "i.deleted_at IS NULL"];
    if (q.kind) {
      params.push(q.kind);
      where.push(`i.kind = $${params.length}`);
    }
    if (q.category) {
      params.push(q.category);
      where.push(`c.slug = $${params.length}`);
    }
    const needle = q.q ? normalizeSearch(q.q) : "";
    if (needle) {
      params.push(`%${escapeLike(needle)}%`);
      where.push(`i.search_text ILIKE $${params.length} ESCAPE '\\'`);
    }
    params.push(q.limit, (q.page - 1) * q.limit);
    const { rows } = await pool.query(
      `SELECT ${ITEM_LIST_COLS}, count(*) OVER()::int AS total
       FROM items i LEFT JOIN categories c ON c.id = i.category_id
       WHERE ${where.join(" AND ")}
       ORDER BY i.created_at DESC, i.id
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    const total = rows[0]?.total ?? 0;
    return c.json({ items: rows.map(({ total: _t, ...x }) => camelize(x)), total, page: q.page, limit: q.limit });
  });

  r.get("/items/:slug", async (c) => {
    const { rows } = await pool.query(
      `SELECT ${ITEM_LIST_COLS}, i.body_en, i.body_ar, c.name_en AS category_name_en, c.name_ar AS category_name_ar
       FROM items i LEFT JOIN categories c ON c.id = i.category_id
       WHERE i.slug = $1 AND i.is_published AND i.deleted_at IS NULL`,
      [c.req.param("slug")],
    );
    if (!rows[0]) throw new ApiError(404, "err.notFound");
    return c.json({ item: camelize(rows[0]) });
  });

  const slotsQuery = z.object({
    from: z.iso.datetime({ offset: true }).optional(),
    to: z.iso.datetime({ offset: true }).optional(),
  });
  r.get("/slots", async (c) => {
    const q = parseQuery(c, slotsQuery);
    const { rows } = await pool.query(
      `SELECT s.id, s.starts_at, s.ends_at FROM availability_slots s
       WHERE s.is_open AND s.starts_at > greatest(now(), $1::timestamptz)
         AND s.starts_at < coalesce($2::timestamptz, now() + interval '90 days')
         AND NOT EXISTS (SELECT 1 FROM appointment_requests r WHERE r.slot_id = s.id AND r.status IN ('new','contacted','confirmed'))
       ORDER BY s.starts_at LIMIT 200`,
      [q.from ?? new Date(0).toISOString(), q.to ?? null],
    );
    return c.json({ slots: rows.map((x) => camelize(x)) });
  });

  r.get("/posts", async (c) => {
    const q = parseQuery(c, listQuery);
    const { rows } = await pool.query(
      `SELECT id, slug, title_en, title_ar, excerpt_en, excerpt_ar, cover_media_id, published_at, count(*) OVER()::int AS total
       FROM posts WHERE is_published AND deleted_at IS NULL AND published_at <= now()
       ORDER BY published_at DESC, id LIMIT $1 OFFSET $2`,
      [q.limit, (q.page - 1) * q.limit],
    );
    return c.json({ posts: rows.map(({ total: _t, ...x }) => camelize(x)), total: rows[0]?.total ?? 0, page: q.page, limit: q.limit });
  });

  r.get("/posts/:slug", async (c) => {
    const { rows } = await pool.query(
      `SELECT id, slug, title_en, title_ar, excerpt_en, excerpt_ar, body_en, body_ar, cover_media_id, published_at
       FROM posts WHERE slug = $1 AND is_published AND deleted_at IS NULL AND published_at <= now()`,
      [c.req.param("slug")],
    );
    if (!rows[0]) throw new ApiError(404, "err.notFound");
    return c.json({ post: camelize(rows[0]) });
  });

  r.get("/settings/public", async (c) => {
    const { rows } = await pool.query(
      "SELECT key, value FROM site_settings WHERE key IN ('whatsapp_number','contact_email','phone')",
    );
    const out: Record<string, unknown> = { whatsappNumber: null, contactEmail: null, phone: null };
    for (const row of rows) out[row.key === "whatsapp_number" ? "whatsappNumber" : row.key === "contact_email" ? "contactEmail" : "phone"] = row.value;
    return c.json({ settings: out });
  });

  // Images are public only while a published item or post uses them.
  r.get("/media/:id", async (c) => {
    const id = c.req.param("id");
    if (!isUuid(id)) throw new ApiError(404, "err.notFound");
    const { rows } = await pool.query(
      `SELECT m.storage_key, m.mime FROM media m WHERE m.id = $1 AND (
         EXISTS (SELECT 1 FROM items i WHERE i.image_id = m.id AND i.is_published AND i.deleted_at IS NULL)
         OR EXISTS (SELECT 1 FROM posts p WHERE p.cover_media_id = m.id AND p.is_published AND p.deleted_at IS NULL AND p.published_at <= now()))`,
      [id],
    );
    if (!rows[0]) throw new ApiError(404, "err.notFound");
    const bytes = await deps.storage.get(rows[0].storage_key);
    if (!bytes) throw new ApiError(404, "err.notFound");
    return new Response(bytes, {
      headers: {
        "Content-Type": rows[0].mime,
        "Cache-Control": "public, max-age=3600",
        "Cross-Origin-Resource-Policy": "cross-origin",
        "Content-Security-Policy": "default-src 'none'",
      },
    });
  });

  return r;
}
