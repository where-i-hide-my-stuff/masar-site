import type { Context } from "hono";
import type { ZodType, z } from "zod";
import type pg from "pg";
import { ApiError } from "./lib/errors.ts";
import { issuesToFields } from "./schemas.ts";

type Queryable = pg.Pool | pg.PoolClient;

const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
export function camelize<T = Record<string, unknown>>(row: Record<string, unknown>): T {
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [camel(k), v])) as T;
}

/** Parse a JSON body with a zod schema. Throws a 422 ApiError with i18n keys per field. */
export async function parseBody<S extends ZodType>(c: Context, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw new ApiError(400, "err.invalidInput");
  }
  const result = schema.safeParse(raw);
  if (!result.success) throw new ApiError(422, "err.summary", issuesToFields(result.error.issues as never));
  return result.data;
}

export function parseQuery<S extends ZodType>(c: Context, schema: S): z.infer<S> {
  const result = schema.safeParse(c.req.query());
  if (!result.success) throw new ApiError(422, "err.summary", issuesToFields(result.error.issues as never));
  return result.data;
}

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export function pgCode(err: unknown): { code?: string; constraint?: string } {
  return err && typeof err === "object" ? (err as { code?: string; constraint?: string }) : {};
}

/** Append-only audit entry. Never put personal data (names, emails, notes) in summary. */
export async function audit(
  db: Queryable,
  actor: string | null,
  action: string,
  entity: string,
  entityId: string | null,
  summary: Record<string, unknown> = {},
) {
  await db.query("INSERT INTO audit_log (actor_user_id, action, entity, entity_id, summary) VALUES ($1,$2,$3,$4,$5)", [
    actor,
    action,
    entity,
    entityId,
    JSON.stringify(summary),
  ]);
}
