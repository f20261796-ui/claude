import "server-only";
import { randomBytes } from "crypto";
import { supabaseAdmin, BUCKET_PRIVATE, BUCKET_PUBLIC } from "@/lib/supabase/admin";
import { giftSchema, toConfig, type Gift, type StarlitConfig } from "./schema";
import { loveConfig, L } from "./config";

export type GiftOrderRow = {
  id: string;
  ref_code: string;
  draft_id: string;
  status: "awaiting_payment" | "pending" | "approved" | "rejected";
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string | null;
  data: Gift;
  created_at: string;
  updated_at: string;
};
export type GiftPaymentRow = {
  id: string;
  order_id: string;
  reference: string;
  screenshot_path: string | null;
  amount: number;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  reviewed_at: string | null;
  created_at: string;
};
export type GiftPageRow = { order_id: string; slug: string; is_published: boolean; snapshot: StarlitConfig; published_at: string | null };

const uuidRe = /^[0-9a-f-]{36}$/i;

export async function getOrder(id: string): Promise<GiftOrderRow | null> {
  if (!uuidRe.test(id)) return null;
  const { data } = await supabaseAdmin().from("gift_orders").select("*").eq("id", id).maybeSingle();
  return (data as GiftOrderRow) ?? null;
}
export async function getLatestGiftPayment(orderId: string): Promise<GiftPaymentRow | null> {
  const { data } = await supabaseAdmin().from("gift_payments").select("*").eq("order_id", orderId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  return (data as GiftPaymentRow) ?? null;
}
export async function getGiftPage(orderId: string): Promise<GiftPageRow | null> {
  const { data } = await supabaseAdmin().from("gift_pages").select("*").eq("order_id", orderId).maybeSingle();
  return (data as GiftPageRow) ?? null;
}
export async function getPublishedGift(slug: string): Promise<StarlitConfig | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const { data } = await supabaseAdmin().from("gift_pages").select("snapshot").eq("slug", slug).eq("is_published", true).maybeSingle();
  return (data?.snapshot as StarlitConfig) ?? null;
}

/** Is this UTR already backing a live claim on either product? */
export async function referenceInUse(reference: string) {
  const db = supabaseAdmin();
  const up = reference.toUpperCase();
  const [a, b] = await Promise.all([
    db.from("payment_submissions").select("id").ilike("reference", up).neq("status", "rejected").limit(1),
    db.from("gift_payments").select("id").ilike("reference", up).neq("status", "rejected").limit(1),
  ]);
  return Boolean(a.data?.length || b.data?.length);
}

function slugBase(to: string, from: string) {
  const s = (x: string) =>
    x.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 20);
  return [s(to), s(from)].filter(Boolean).join("-and-") || "for-you";
}

async function uniqueGiftSlug(order: GiftOrderRow) {
  // random suffix: gift links should not be guessable from the names
  const base = slugBase(order.data.to, order.data.from);
  for (let i = 0; i < 6; i++) {
    const slug = `${base}-${randomBytes(3).toString("hex")}`;
    const { data } = await supabaseAdmin().from("gift_pages").select("order_id").eq("slug", slug).maybeSingle();
    if (!data) return slug;
  }
  return `${base}-${randomBytes(6).toString("hex")}`;
}

async function clearPublic(orderId: string) {
  const db = supabaseAdmin();
  const dir = `gift/${orderId}`;
  const { data } = await db.storage.from(BUCKET_PUBLIC).list(dir, { limit: 50 });
  if (data?.length) await db.storage.from(BUCKET_PUBLIC).remove(data.map((f) => `${dir}/${f.name}`));
}

async function copyPublic(privatePath: string, dest: string) {
  const db = supabaseAdmin();
  const { data: blob } = await db.storage.from(BUCKET_PRIVATE).download(privatePath);
  if (!blob) return "";
  const ext = privatePath.split(".").pop() ?? "jpg";
  const to = `${dest}-${randomBytes(4).toString("hex")}.${ext}`;
  const up = await db.storage.from(BUCKET_PUBLIC).upload(to, blob, { contentType: blob.type || undefined, upsert: true });
  if (up.error) return "";
  return db.storage.from(BUCKET_PUBLIC).getPublicUrl(to).data.publicUrl;
}

export async function publishGift(orderId: string): Promise<GiftPageRow> {
  const order = await getOrder(orderId);
  if (!order) throw new Error("Order not found");
  if (order.status !== "approved") throw new Error("Payment must be approved before publishing");
  const g = giftSchema.parse({ ...order.data, consent: true });
  const existing = await getGiftPage(orderId);
  const slug = existing?.slug ?? (await uniqueGiftSlug(order));
  await clearPublic(orderId);
  const urls = await Promise.all(g.photos.map((p, i) => copyPublic(p.path, `gift/${orderId}/photo-${i}`)));
  const snapshot = toConfig(g, slug, urls, loveConfig.siteUrl + L("/"));
  const { data, error } = await supabaseAdmin()
    .from("gift_pages")
    .upsert({ order_id: orderId, slug, snapshot, is_published: true, published_at: new Date().toISOString() }, { onConflict: "order_id" })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as GiftPageRow;
}

export async function unpublishGift(orderId: string) {
  const { error } = await supabaseAdmin().from("gift_pages").update({ is_published: false }).eq("order_id", orderId);
  if (error) throw new Error(error.message);
  await clearPublic(orderId);
}

/** Admin preview with short-lived signed URLs (no copying). */
export async function previewConfig(orderId: string): Promise<StarlitConfig | null> {
  const order = await getOrder(orderId);
  if (!order) return null;
  const g = giftSchema.parse({ ...order.data, consent: true });
  const db = supabaseAdmin();
  const urls = await Promise.all(
    g.photos.map(async (p) => (await db.storage.from(BUCKET_PRIVATE).createSignedUrl(p.path, 1800)).data?.signedUrl ?? ""),
  );
  return toConfig(g, `preview-${order.ref_code}`, urls, loveConfig.siteUrl + L("/"));
}

export async function deleteGiftFiles(order: GiftOrderRow) {
  const db = supabaseAdmin();
  for (const dir of [`drafts/${order.draft_id}/gift`, `payments/gift-${order.id}`]) {
    const { data } = await db.storage.from(BUCKET_PRIVATE).list(dir, { limit: 200 });
    if (data?.length) await db.storage.from(BUCKET_PRIVATE).remove(data.map((f) => `${dir}/${f.name}`));
  }
  await clearPublic(order.id);
}
