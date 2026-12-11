import { NextResponse } from "next/server";
import { z } from "zod";
import { flattenErrors } from "@/lib/schema";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getOrder, referenceInUse } from "@/lib/starlit/data";
import { loveConfig } from "@/lib/starlit/config";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const body = z.object({
  orderId: z.uuid(),
  reference: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6,40}$/, "Enter the UPI transaction ID / UTR (letters and digits only)"),
  screenshotPath: z.string().max(300).optional().default(""),
});

/** Records a payment CLAIM as pending. Only an admin can approve it. */
export async function POST(req: Request) {
  if (!rateLimit(`gpay:${clientIp(req)}`, 10, 10 * 60_000))
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the details.", fields: flattenErrors(parsed.error) }, { status: 422 });
  const { orderId, reference, screenshotPath } = parsed.data;
  const order = await getOrder(orderId);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.status === "pending") return NextResponse.json({ error: "Your payment is already awaiting verification." }, { status: 409 });
  if (order.status === "approved") return NextResponse.json({ error: "This payment has already been verified." }, { status: 409 });
  if (screenshotPath && (!screenshotPath.startsWith(`payments/gift-${orderId}/`) || screenshotPath.includes("..")))
    return NextResponse.json({ error: "Invalid screenshot reference." }, { status: 400 });
  if (await referenceInUse(reference))
    return NextResponse.json({ error: "This transaction reference has already been submitted.", fields: { reference: "Already used" } }, { status: 409 });
  const db = supabaseAdmin();
  const { error } = await db.from("gift_payments").insert({ order_id: orderId, reference, screenshot_path: screenshotPath || null, amount: loveConfig.price, status: "pending" });
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "This transaction reference has already been submitted." }, { status: 409 });
    console.error("gift payment insert failed", error);
    return NextResponse.json({ error: "Couldn't submit payment. Please try again." }, { status: 500 });
  }
  await db.from("gift_orders").update({ status: "pending" }).eq("id", orderId);
  return NextResponse.json({ ok: true });
}
