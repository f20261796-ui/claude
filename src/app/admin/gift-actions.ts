"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { deleteGiftFiles, getGiftPage, getOrder, publishGift, unpublishGift } from "@/lib/starlit/data";

type Result = { ok: true; message?: string } | { ok: false; error: string };
const uuid = z.uuid();
async function guard() {
  const a = await getAdmin();
  if (!a) throw new Error("Not authorized");
  return a;
}

export async function approveGiftPayment(paymentId: string): Promise<Result> {
  const admin = await guard();
  if (!uuid.safeParse(paymentId).success) return { ok: false, error: "Invalid payment" };
  const db = supabaseAdmin();
  const { data: pay } = await db.from("gift_payments").select("id, order_id, status").eq("id", paymentId).maybeSingle();
  if (!pay) return { ok: false, error: "Payment not found" };
  if (pay.status === "approved") return { ok: false, error: "Already approved" };
  const now = new Date().toISOString();
  const { error } = await db.from("gift_payments").update({ status: "approved", reviewed_by: admin.id, reviewed_at: now, admin_note: null }).eq("id", paymentId);
  if (error) return { ok: false, error: error.code === "23505" ? "This reference is already used by another live payment." : error.message };
  await db.from("gift_payments").update({ status: "rejected", admin_note: "Superseded by an approved payment", reviewed_at: now, reviewed_by: admin.id }).eq("order_id", pay.order_id).eq("status", "pending");
  await db.from("gift_orders").update({ status: "approved" }).eq("id", pay.order_id);
  revalidatePath("/admin/gifts", "layout");
  try {
    const p = await publishGift(pay.order_id);
    return { ok: true, message: `Approved and published at /for/${p.slug}` };
  } catch (e) {
    return { ok: true, message: `Approved, but publishing failed: ${(e as Error).message}` };
  }
}

export async function rejectGiftPayment(paymentId: string, note: string): Promise<Result> {
  const admin = await guard();
  if (!uuid.safeParse(paymentId).success) return { ok: false, error: "Invalid payment" };
  const db = supabaseAdmin();
  const { data: pay } = await db.from("gift_payments").select("id, order_id").eq("id", paymentId).maybeSingle();
  if (!pay) return { ok: false, error: "Payment not found" };
  await db.from("gift_payments").update({ status: "rejected", admin_note: note.slice(0, 500) || null, reviewed_by: admin.id, reviewed_at: new Date().toISOString() }).eq("id", paymentId);
  const { data: ok } = await db.from("gift_payments").select("id").eq("order_id", pay.order_id).eq("status", "approved").limit(1);
  if (!ok?.length) {
    await db.from("gift_orders").update({ status: "rejected" }).eq("id", pay.order_id);
    const pg = await getGiftPage(pay.order_id);
    if (pg?.is_published) await unpublishGift(pay.order_id);
  }
  revalidatePath("/admin/gifts", "layout");
  return { ok: true, message: "Rejected. The buyer can resubmit from their status page." };
}

export async function publishGiftAction(orderId: string): Promise<Result> {
  await guard();
  try {
    const p = await publishGift(orderId);
    revalidatePath("/admin/gifts", "layout");
    return { ok: true, message: `Published at /for/${p.slug}` };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function unpublishGiftAction(orderId: string): Promise<Result> {
  await guard();
  try {
    await unpublishGift(orderId);
    revalidatePath("/admin/gifts", "layout");
    return { ok: true, message: "Unpublished" };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function deleteGiftAction(orderId: string): Promise<Result> {
  await guard();
  const o = await getOrder(orderId);
  if (!o) return { ok: false, error: "Not found" };
  await deleteGiftFiles(o);
  const { error } = await supabaseAdmin().from("gift_orders").delete().eq("id", orderId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/gifts", "layout");
  redirect("/admin/gifts");
}
