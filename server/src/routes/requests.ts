import { Hono } from "hono";
import type { Deps, Env } from "../types.ts";
import { ApiError } from "../lib/errors.ts";
import { allow, hashKey } from "../lib/ratelimit.ts";
import { ownerNotification, visitorReceipt } from "../lib/mailer.ts";
import { withTx } from "../db/pool.ts";
import { appointmentInput, issuesToFields } from "../schemas.ts";
import { pgCode } from "../util.ts";

const ref = (id: string) => id.slice(0, 8).toUpperCase();

export function requestRoutes(deps: Deps) {
  const { pool, config } = deps;
  const r = new Hono<Env>();

  r.post("/appointment-requests", async (c) => {
    // 1. Raw body first (already size-limited by middleware)
    let raw: unknown;
    try {
      raw = await c.req.json();
    } catch {
      throw new ApiError(400, "err.invalidInput");
    }
    // 2. Honeypot: bots fill the hidden field. Generic answer, no database work.
    if (raw && typeof raw === "object" && typeof (raw as { website?: unknown }).website === "string" && (raw as { website: string }).website !== "") {
      throw new ApiError(400, "err.spam");
    }
    // 3. Rate limit on a salted hash of the client address (the address itself is never stored)
    const ip = (c.req.header(config.TRUSTED_IP_HEADER) ?? "unknown").split(",").at(-1)!.trim();
    const day = new Date().toISOString().slice(0, 10);
    const key = await hashKey(config.RATE_LIMIT_SALT, ["appointments", day, ip]);
    if (!(await allow(pool, key, 600, 5))) throw new ApiError(429, "err.rateLimit");

    // 4. Validate
    const idem = c.req.header("Idempotency-Key") ?? "";
    if (idem.length < 8 || idem.length > 100) throw new ApiError(422, "err.summary", { "Idempotency-Key": "err.invalidInput" });
    const parsed = appointmentInput.safeParse(raw);
    if (!parsed.success) throw new ApiError(422, "err.summary", issuesToFields(parsed.error.issues as never));
    const d = parsed.data;

    const respond = (row: { id: string; status: string; starts_at: Date }, status: 200 | 201) =>
      c.json({ request: { ref: ref(row.id), status: row.status, slotStartsAt: row.starts_at } }, status);

    // 5. Replay of the same request (double click, retry after a timeout): return the original, no second row
    const replay = async () => {
      const { rows } = await pool.query(
        `SELECT r.id, r.status, r.slot_id, r.email, s.starts_at FROM appointment_requests r JOIN availability_slots s ON s.id = r.slot_id WHERE r.idempotency_key = $1`,
        [idem],
      );
      const existing = rows[0];
      if (!existing) return null;
      if (existing.slot_id !== d.slotId || existing.email !== d.email) throw new ApiError(409, "err.idempotencyMismatch");
      return respond(existing, 200);
    };
    const replayed = await replay();
    if (replayed) return replayed;

    try {
      const saved = await withTx(pool, async (tx) => {
        const slot = (await tx.query("SELECT id, starts_at, is_open FROM availability_slots WHERE id = $1", [d.slotId])).rows[0];
        if (!slot) throw new ApiError(404, "err.slotNotFound");
        const future = (await tx.query("SELECT $1::timestamptz > now() AS ok", [slot.starts_at])).rows[0].ok;
        if (!slot.is_open || !future) throw new ApiError(409, "err.slotTaken");
        let itemTitle = "";
        if (d.itemId) {
          const item = (
            await tx.query("SELECT title_en FROM items WHERE id = $1 AND is_published AND deleted_at IS NULL", [d.itemId])
          ).rows[0];
          if (!item) throw new ApiError(422, "err.summary", { itemId: "err.itemInvalid" });
          itemTitle = item.title_en;
        }
        const ins = await tx.query(
          `INSERT INTO appointment_requests (slot_id, item_id, name, email, phone, note, locale, idempotency_key, consent_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now()) RETURNING id, status`,
          [d.slotId, d.itemId ?? null, d.name, d.email, d.phone ?? null, d.note ?? null, d.locale, idem],
        );
        return { id: ins.rows[0].id as string, status: ins.rows[0].status as string, starts_at: slot.starts_at as Date, itemTitle };
      });

      // Saved. Emails are best effort and can never undo or block the saved request.
      deps.defer(notify(deps, d, saved));
      return respond(saved, 201);
    } catch (err) {
      const { code, constraint } = pgCode(err);
      if (code === "23505" && constraint === "one_active_request_per_slot") throw new ApiError(409, "err.slotTaken");
      if (code === "23505" && constraint === "appointment_requests_idempotency_key_key") {
        const again = await replay();
        if (again) return again;
      }
      throw err;
    }
  });

  return r;
}

async function notify(
  deps: Deps,
  d: { name: string; email: string; locale: "en" | "ar" },
  saved: { id: string; starts_at: Date; itemTitle: string },
) {
  try {
    const slot = saved.starts_at.toISOString();
    const item = saved.itemTitle || "-";
    if (deps.config.OWNER_NOTIFY_EMAIL) {
      await deps.mailer.send({ to: deps.config.OWNER_NOTIFY_EMAIL, ...ownerNotification({ name: d.name, slot, item }) });
    }
    const { rows } = await deps.pool.query("SELECT value FROM site_settings WHERE key = 'visitor_receipt_enabled'");
    if (rows[0]?.value === true) {
      await deps.mailer.send({ to: d.email, ...visitorReceipt({ locale: d.locale, name: d.name, slot, item, ref: ref(saved.id) }) });
    }
  } catch (err) {
    console.error("email failed (request is saved):", (err as Error).message);
  }
}
