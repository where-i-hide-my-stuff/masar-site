import { z } from "zod";
import { toWesternDigits } from "./lib/normalize.ts";

const noControl = (s: string) => !/[\u0000-\u001f\u007f]/.test(s);
const noControlExceptNewline = (s: string) => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s);
const emptyToUndef = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

/** Messages are i18n keys from the copy deck, so the frontend can show them in either language. */
export const appointmentInput = z.object({
  slotId: z.uuid({ error: "err.slotRequired" }),
  itemId: z.preprocess(emptyToUndef, z.uuid({ error: "err.itemInvalid" }).nullish()),
  name: z
    .string({ error: "err.nameRequired" })
    .trim()
    .min(1, "err.nameRequired")
    .max(80, "err.nameLong")
    .refine(noControl, "err.nameRequired"),
  email: z
    .string({ error: "err.emailRequired" })
    .trim()
    .min(1, "err.emailRequired")
    .max(254, "err.emailInvalid")
    .pipe(z.email({ error: "err.emailInvalid" }))
    .transform((s) => s.toLowerCase()),
  phone: z.preprocess(
    (v) => (typeof v === "string" ? emptyToUndef(toWesternDigits(v).trim()) : v),
    z.string().regex(/^\+?[0-9 ]{5,20}$/, "err.phoneInvalid").nullish(),
  ),
  note: z.preprocess(emptyToUndef, z.string().trim().max(500, "err.noteLong").refine(noControlExceptNewline, "err.noteLong").nullish()),
  locale: z.enum(["en", "ar"], { error: "err.invalidInput" }),
  consent: z.literal(true, { error: "err.consentRequired" }),
  website: z.string().max(200).optional(), // honeypot: real visitors never fill this
});

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "err.slugInvalid").max(100, "err.slugInvalid");
const text = (max: number, min = 0) => z.string().trim().min(min, "err.invalidInput").max(max, "err.invalidInput");
const uuidOrNull = z.uuid({ error: "err.invalidInput" }).nullable();

const itemFields = {
  slug,
  kind: z.enum(["course", "project"]),
  categoryId: uuidOrNull.optional(),
  titleEn: text(200, 1),
  titleAr: text(200, 1),
  summaryEn: text(500),
  summaryAr: text(500),
  bodyEn: text(20000),
  bodyAr: text(20000),
  priceUsd: z.number().min(0).max(99999.99).nullable().optional(),
  imageId: uuidOrNull.optional(),
  isPublished: z.boolean(),
  isDemo: z.boolean(),
};
export const itemCreate = z.object({
  ...itemFields,
  summaryEn: itemFields.summaryEn.default(""),
  summaryAr: itemFields.summaryAr.default(""),
  bodyEn: itemFields.bodyEn.default(""),
  bodyAr: itemFields.bodyAr.default(""),
  isPublished: itemFields.isPublished.default(false),
  isDemo: itemFields.isDemo.default(true),
});
export const itemUpdate = z.object(itemFields).partial().extend({ expectedVersion: z.number().int().min(1) });

const postFields = {
  slug,
  titleEn: text(200, 1),
  titleAr: text(200, 1),
  excerptEn: text(500),
  excerptAr: text(500),
  bodyEn: text(50000),
  bodyAr: text(50000),
  coverMediaId: uuidOrNull.optional(),
  isPublished: z.boolean(),
};
export const postCreate = z.object({
  ...postFields,
  excerptEn: postFields.excerptEn.default(""),
  excerptAr: postFields.excerptAr.default(""),
  bodyEn: postFields.bodyEn.default(""),
  bodyAr: postFields.bodyAr.default(""),
  isPublished: postFields.isPublished.default(false),
});
export const postUpdate = z.object(postFields).partial().extend({ expectedVersion: z.number().int().min(1) });

const categoryFields = {
  slug,
  nameEn: text(100, 1),
  nameAr: text(100, 1),
  sortOrder: z.number().int().min(0).max(10000),
};
export const categoryCreate = z.object({
  ...categoryFields,
  sortOrder: categoryFields.sortOrder.default(0),
});
export const categoryUpdate = z.object(categoryFields).partial();

export const slotsCreate = z.object({
  slots: z
    .array(z.object({ startsAt: z.iso.datetime({ offset: true }), endsAt: z.iso.datetime({ offset: true }) }))
    .min(1)
    .max(100),
});
export const slotUpdate = z.object({ isOpen: z.boolean() });

export const statusUpdate = z.object({ status: z.enum(["new", "contacted", "confirmed", "cancelled"]) });

export const settingValidators = {
  whatsapp_number: z.string().regex(/^[0-9]{8,15}$/, "err.invalidInput").nullable(),
  contact_email: z.email({ error: "err.emailInvalid" }).max(254).nullable(),
  phone: z.string().regex(/^\+?[0-9 ]{5,20}$/, "err.phoneInvalid").nullable(),
  visitor_receipt_enabled: z.boolean(),
  retention_days: z.number().int().min(30).max(730),
} as const;
export const settingUpdate = z.object({
  key: z.enum(Object.keys(settingValidators) as [keyof typeof settingValidators, ...(keyof typeof settingValidators)[]]),
  value: z.unknown(),
});

export const listQuery = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type Issue = { path: PropertyKey[]; message: string };
/** Turn zod issues into { field: i18nKey }. Unknown messages fall back to a generic key. */
export function issuesToFields(issues: Issue[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const field = i.path.map(String).join(".") || "_";
    if (!(field in out)) out[field] = i.message.startsWith("err.") || i.message.startsWith("admin.") ? i.message : "err.invalidInput";
  }
  return out;
}
