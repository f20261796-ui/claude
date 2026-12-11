import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrder, getGiftPage, type GiftPaymentRow } from "@/lib/starlit/data";
import { signedUrl } from "@/lib/data";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { StatusBadge, fmtDate } from "@/components/admin/ui";
import { GiftDelete, GiftPaymentActions, GiftPublishActions } from "@/components/admin/GiftActions";
import { giftUrl, L } from "@/lib/starlit/config";

export default async function GiftDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = await getOrder(id);
  if (!o) notFound();
  const [{ data: pays }, page] = await Promise.all([supabaseAdmin().from("gift_payments").select("*").eq("order_id", id).order("created_at", { ascending: false }), getGiftPage(id)]);
  const payments = (pays ?? []) as GiftPaymentRow[];
  const [shots, photos] = await Promise.all([Promise.all(payments.map((p) => signedUrl(p.screenshot_path))), Promise.all((o.data.photos ?? []).map((p) => signedUrl(p.path)))]);
  const d = o.data;
  return (
    <main className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Link href="/admin/gifts" className="label text-[10px] text-ash hover:text-bone">← All gifts</Link>
          <h1 className="display mt-1 text-4xl md:text-6xl">For {d.to} ♥ {d.from}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-bone/55">
            <span className="font-mono">{o.ref_code}</span><StatusBadge status={o.status} /><span>{fmtDate(o.created_at)}</span><span className="capitalize">{d.occasion}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/gifts/${id}/preview`} target="_blank" className="label rounded-full border border-bone/20 px-4 py-2.5 text-[10px] hover:border-bone">Preview gift ↗</Link>
          <Link href={L(`/status/${id}`)} target="_blank" className="label rounded-full border border-bone/20 px-4 py-2.5 text-[10px] hover:border-bone">Buyer status page ↗</Link>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <section className="rounded-2xl border border-line bg-ink-2 p-5">
            <h3 className="label mb-4 text-blood">Payments</h3>
            {!payments.length && <p className="text-sm text-bone/45">No payment submitted yet.</p>}
            <div className="space-y-5">
              {payments.map((p, i) => (
                <div key={p.id} className="space-y-3 border-b border-line pb-5 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between"><span className="font-mono">{p.reference}</span><StatusBadge status={p.status} /></div>
                  <p className="text-xs text-bone/45">₹{p.amount} · {fmtDate(p.created_at)}</p>
                  {p.admin_note && <p className="text-xs text-bone/60">Note: {p.admin_note}</p>}
                  {shots[i] ? (
                    <a href={shots[i]} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={shots[i]} alt="Payment screenshot" className="max-h-80 w-full bg-black object-contain" />
                    </a>
                  ) : <p className="text-xs text-bone/35">No screenshot.</p>}
                  <GiftPaymentActions paymentId={p.id} status={p.status} />
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-2xl border border-line bg-ink-2 p-5">
            <h3 className="label mb-4 text-blood">Gift page</h3>
            {page ? <a href={`/for/${page.slug}`} target="_blank" rel="noreferrer" className="mb-2 block break-all font-mono text-sm text-emerald-400 hover:underline">{giftUrl(page.slug)}</a> : <p className="mb-4 text-sm text-bone/45">Not generated yet.</p>}
            <GiftPublishActions orderId={id} canPublish={o.status === "approved"} isPublished={!!page?.is_published} />
          </section>
          <section className="rounded-2xl border border-line bg-ink-2 p-5">
            <h3 className="label mb-4 text-blood">Buyer</h3>
            <p>{o.buyer_name}</p><p className="text-sm text-bone/60">{o.buyer_email}</p>{o.buyer_phone && <p className="text-sm text-bone/60">{o.buyer_phone}</p>}
          </section>
          <section className="rounded-2xl border border-line bg-ink-2 p-5"><h3 className="label mb-4 text-blood">Danger zone</h3><GiftDelete orderId={id} /></section>
        </div>
        <div className="space-y-4 lg:col-span-2">
          <section className="rounded-2xl border border-line bg-ink-2 p-5">
            <h3 className="label mb-4 text-blood">Story</h3>
            <p className="text-sm">Together since <b>{d.start}</b> · asks “{d.question || (d.occasion === "proposal" ? "Will you marry me?" : "Will you be my Valentine?")}”</p>
            <div className="mt-4 space-y-2 text-sm text-bone/75">{(d.letter ?? []).map((p, i) => <p key={i}>{p}</p>)}</div>
          </section>
          <section className="rounded-2xl border border-line bg-ink-2 p-5">
            <h3 className="label mb-4 text-blood">Photos ({photos.filter(Boolean).length})</h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {photos.map((u, i) => u && (
                <figure key={i}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
                  <figcaption className="mt-1 text-xs text-bone/60">{d.photos![i].label} — {d.photos![i].caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
          <section className="rounded-2xl border border-line bg-ink-2 p-5">
            <h3 className="label mb-4 text-blood">Reasons</h3>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-bone/75">{(d.reasons ?? []).map((r, i) => <li key={i}>{r}</li>)}</ol>
          </section>
        </div>
      </div>
    </main>
  );
}
