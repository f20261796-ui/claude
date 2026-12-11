import { z } from "zod";

const t = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`).optional().default("");
const path = z.string().max(300).optional().default("");

export const OCCASIONS = ["valentine", "proposal"] as const;

export const giftSchema = z.object({
  draftId: z.uuid(),
  buyer: z.object({
    name: z.string().trim().min(1, "Your name, please").max(80),
    email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
    phone: z
      .string()
      .trim()
      .max(32)
      .optional()
      .default("")
      .refine((v) => !v || /^[+()\-\s0-9]{7,20}$/.test(v), "Enter a valid phone number"),
  }),
  to: z.string().trim().min(1, "Who is it for?").max(40),
  from: z.string().trim().min(1, "How should we sign it?").max(40),
  start: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the date you got together")
    .refine((v) => {
      const d = new Date(v + "T00:00:00");
      return !isNaN(+d) && d <= new Date() && d.getFullYear() >= 1950;
    }, "That date has to be in the past"),
  occasion: z.enum(OCCASIONS).default("valentine"),
  question: t(80),
  yesLine: t(80),
  finale: t(80),
  letter: z.array(z.string().trim().max(600)).max(6).default([]),
  moments: z.array(z.string().trim().max(140)).max(12).default([]),
  photos: z
    .array(z.object({ path: z.string().max(300), label: t(24), caption: t(120) }))
    .max(6)
    .default([]),
  reasons: z.array(z.string().trim().max(160)).max(12).default([]),
  open: z
    .array(z.object({ title: t(40), text: t(700) }))
    .max(4)
    .default([]),
  coupons: z
    .array(z.object({ title: t(60), text: t(140) }))
    .max(3)
    .default([]),
  consent: z.literal(true, { error: "Please confirm so we can publish the gift" }),
  // unused but reserved
  sky: path,
});

export type GiftInput = z.input<typeof giftSchema>;
export type Gift = z.output<typeof giftSchema>;

/** What the gift page receives as window.STARLIT */
export type StarlitConfig = {
  key: string;
  to: string;
  from: string;
  start: string;
  occasion: "valentine" | "proposal";
  question?: string;
  yesLine?: string;
  finale?: string;
  letter?: string[];
  moments?: string[];
  photos?: { src: string; label?: string; caption?: string }[];
  reasons?: string[];
  open?: [string, string[]][];
  coupons?: [string, string][];
  brandUrl?: string;
  sky?: string;
};

/** Turns a validated order into the page config, given URLs for its photos. */
export function toConfig(g: Gift, key: string, photoUrls: string[], brandUrl: string): StarlitConfig {
  const clean = (a: string[]) => a.map((s) => s.trim()).filter(Boolean);
  return {
    key,
    to: g.to,
    from: g.from,
    start: g.start,
    occasion: g.occasion,
    question: g.question || undefined,
    yesLine: g.yesLine || undefined,
    finale: g.finale || undefined,
    letter: clean(g.letter),
    moments: g.moments.map((s) => s.trim()),
    photos: g.photos.map((p, i) => ({ src: photoUrls[i] ?? "", label: p.label, caption: p.caption })).filter((p) => p.src),
    reasons: g.reasons.map((s) => s.trim()),
    open: g.open.map((o) => [o.title.trim(), clean(o.text.split(/\n+/))] as [string, string[]]),
    coupons: g.coupons.map((c) => [c.title.trim(), c.text.trim()] as [string, string]),
    brandUrl,
  };
}
