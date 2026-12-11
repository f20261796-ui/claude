import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { StatusBadge, fmtDate } from "@/components/admin/ui";

const FILTERS = [["all", "All"], ["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"], ["awaiting_payment", "Awaiting payment"]] as const;
type Row = { id: string; ref_code: string; buyer_name: string; buyer_email: string; status: string; created_at: string; data: { to: string; from: string }; gift_payments: { reference: string; created_at: string }[]; gift_pages: { slug: string; is_published: boolean } | null };

export default async function Gifts({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const sp = await searchParams;
  const status = FILTERS.some(([k]) => k === sp.status) ? sp.status! : "all";
  const q = (sp.q ?? "").replace(/[^\p{L}\p{N}@.\-_ ]/gu, "").trim().slice(0, 60);
  const page = Math.max(1, Number(sp.page) || 1);
  const db = supabaseAdmin();
  let query = db
    .from("gift_orders")
    .select("id, ref_code, buyer_name, buyer_email, status, created_at, data, gift_payments(reference, created_at), gift_pages(slug, is_published)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * 25, page * 25 - 1);
  if (status !== "all") query = query.eq("status", status);
  if (q) query = query.or(`buyer_name.ilike.%${q}%,buyer_email.ilike.%${q}%,ref_code.ilike.%${q}%`);
  const [{ data, count }, stats] = await Promise.all([query, db.rpc("gift_stats")]);
  const s = (stats.data ?? {}) as Record<string, number>;
  const rows = (data ?? []) as unknown as Row[];
  return (
    <main>
      <h1 className="display mb-2 text-5xl md:text-7xl">Starlit gifts<span className="text-blood">.</span></h1>
      <p className="mb-8 text-sm text-bone/50">Valentine&apos;s & proposal gift sites</p>
      <div className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {([["Orders", s.orders], ["Pending", s.pending], ["Approved", s.approved], ["Rejected", s.rejected], ["Live", s.published], ["Revenue", `₹${(s.revenue ?? 0).toLocaleString("en-IN")}`]] as const).map(([l, v], i) => (
          <div key={l} className={`rounded-2xl border p-4 ${i === 1 && Number(v) > 0 ? "border-amber-400/60 bg-amber-400/5" : "border-line bg-ink-2"}`}>
            <p className="label text-[10px] text-ash">{l}</p>
            <p className="mt-3 font-display text-3xl font-bold">{v ?? 0}</p>
          </div>
        ))}
      </div>
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {FILTERS.map(([k, l]) => (
            <Link key={k} href={`?${new URLSearchParams({ ...(q ? { q } : {}), ...(k !== "all" ? { status: k } : {}) })}`} className={`label whitespace-nowrap rounded-full px-4 py-2.5 text-[10px] ${status === k ? "bg-blood text-bone" : "border border-line text-bone/70"}`}>
              {l}
            </Link>
          ))}
        </div>
        <form className="flex gap-2">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder="Search buyer, email or SL-…" className="h-11 w-full rounded-full border border-line bg-ink-2 px-5 text-sm outline-none focus:border-blood md:w-72" />
          <button className="label h-11 rounded-full bg-bone px-5 text-[10px] text-ink">Search</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-ink-2">
            <tr className="label text-[10px] text-ash">
              <th className="px-4 py-3 font-normal">ID</th><th className="px-4 py-3 font-normal">Gift</th><th className="px-4 py-3 font-normal">Buyer</th><th className="px-4 py-3 font-normal">Payment ref</th><th className="px-4 py-3 font-normal">Status</th><th className="px-4 py-3 font-normal">Link</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const pay = [...r.gift_payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
              return (
                <tr key={r.id} className="border-t border-line hover:bg-bone/[0.03]">
                  <td className="px-4 py-3 font-mono text-xs"><Link href={`/admin/gifts/${r.id}`} className="hover:text-blood">{r.ref_code}</Link></td>
                  <td className="px-4 py-3"><Link href={`/admin/gifts/${r.id}`} className="font-medium hover:text-blood">For {r.data?.to} ♥ {r.data?.from}</Link><span className="block text-xs text-bone/40">{fmtDate(r.created_at)}</span></td>
                  <td className="px-4 py-3 text-xs">{r.buyer_name}<span className="block text-bone/45">{r.buyer_email}</span></td>
                  <td className="px-4 py-3 font-mono text-xs">{pay?.reference ?? "—"}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3 text-xs">{r.gift_pages?.is_published ? <a href={`/for/${r.gift_pages.slug}`} target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">/for/{r.gift_pages.slug} ↗</a> : "—"}</td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={6} className="px-4 py-16 text-center text-bone/40">No gift orders yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm text-bone/50">{count ?? 0} total</p>
    </main>
  );
}
