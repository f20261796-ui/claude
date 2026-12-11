import { NextResponse } from "next/server";
import { giftSchema } from "@/lib/starlit/schema";
import { flattenErrors } from "@/lib/schema";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  if (!rateLimit(`gift:${clientIp(req)}`, 10, 10 * 60_000))
    return NextResponse.json({ error: "Too many orders. Please try again later." }, { status: 429 });
  const parsed = giftSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Some details need fixing.", fields: flattenErrors(parsed.error) }, { status: 422 });
  const g = parsed.data;
  const own = `drafts/${g.draftId}/gift/`;
  if (g.photos.some((p) => !p.path.startsWith(own) || p.path.includes("..")))
    return NextResponse.json({ error: "Invalid photo reference." }, { status: 400 });

  const db = supabaseAdmin();
  const { data: existing } = await db.from("gift_orders").select("id, ref_code").eq("draft_id", g.draftId).maybeSingle();
  if (existing) return NextResponse.json({ id: existing.id, ref: existing.ref_code }); // idempotent re-submit

  const { data: ref, error: refErr } = await db.rpc("gen_gift_ref");
  if (refErr || !ref) return NextResponse.json({ error: "We couldn't save your gift. Please try again." }, { status: 500 });
  const { consent: _c, buyer, draftId, ...data } = g;
  void _c;
  const { data: row, error } = await db
    .from("gift_orders")
    .insert({ ref_code: ref, draft_id: draftId, buyer_name: buyer.name, buyer_email: buyer.email, buyer_phone: buyer.phone || null, data: { ...data, draftId, buyer } })
    .select("id, ref_code")
    .single();
  if (error || !row) {
    console.error("gift order insert failed", error);
    return NextResponse.json({ error: "We couldn't save your gift. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ id: row.id, ref: row.ref_code });
}
