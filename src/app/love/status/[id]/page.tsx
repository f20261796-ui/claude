import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getOrder, getLatestGiftPayment, getGiftPage } from "@/lib/starlit/data";
import { getSetting } from "@/lib/data";
import { giftUrl, L } from "@/lib/starlit/config";
import { AutoRefresh, ShareBar } from "@/components/pay/StatusClient";
import { LoveButton } from "@/components/love/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your gift", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = await getOrder(id);
  if (!o) notFound();
  const [pay, page, delivery] = await Promise.all([getLatestGiftPayment(id), getGiftPage(id), getSetting<string>("delivery_message", "Usually live within a few hours of payment verification.")]);
  const live = o.status === "approved" && page?.is_published;
  const url = page ? giftUrl(page.slug) : "";
  const steps = [
    ["Your story is saved", true],
    ["Payment submitted", o.status !== "awaiting_payment"],
    ["Payment verified", o.status === "approved"],
    ["Their sky is live", !!live],
  ] as const;
  return (
    <main className="mx-auto max-w-3xl px-5 pb-28 pt-28 md:px-10">
      <AutoRefresh active={!live} />
      <p className="text-sm uppercase tracking-[0.25em] text-[#ff8fae]">Order {o.ref_code}</p>
      <h1 className="mt-4 font-serif text-5xl italic leading-[0.95] md:text-7xl">
        {live ? (
          <>
            {o.data.to}&apos;s sky <span className="text-[#ff8fae]">is live.</span>
          </>
        ) : (
          <>
            Making {o.data.to}&apos;s <span className="text-[#ff8fae]">sky.</span>
          </>
        )}
      </h1>
      <ol className="mt-10 space-y-4">
        {steps.map(([t, ok]) => (
          <li key={t} className={`flex items-center gap-4 ${ok ? "" : "text-[#fbe9ef]/40"}`}>
            <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-sm ${ok ? "border-[#ff4f86] bg-[#ff4f86] text-white" : "border-white/25"}`}>{ok ? "✓" : ""}</span>
            {t}
          </li>
        ))}
      </ol>
      <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.04] p-6 md:p-8">
        {live ? (
          <>
            <p className="mb-4 text-[#fbe9ef]/80">Send this link to {o.data.to}. Tell them to press and hold the heart.</p>
            <ShareBar url={url} name={`a little sky for ${o.data.to}`} />
            <div className="mt-6">
              <LoveButton href={`/for/${page!.slug}`} external>
                Open it
              </LoveButton>
            </div>
          </>
        ) : o.status === "rejected" ? (
          <>
            <p className="text-[#ff8fae]">We couldn&apos;t verify your payment.</p>
            <p className="mt-2 text-[#fbe9ef]/75">{pay?.admin_note || "The reference didn't match a payment we received."}</p>
            <div className="mt-6">
              <LoveButton href={L(`/pay/${o.id}`)}>Resubmit payment</LoveButton>
            </div>
          </>
        ) : o.status === "awaiting_payment" ? (
          <>
            <p className="text-[#fbe9ef]/75">We haven&apos;t received your payment details yet.</p>
            <div className="mt-6">
              <LoveButton href={L(`/pay/${o.id}`)}>Complete payment</LoveButton>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm uppercase tracking-widest text-[#fbe9ef]/50">What happens now</p>
            <p className="mt-2 text-lg">{delivery}</p>
            {pay && <p className="mt-3 text-sm text-[#fbe9ef]/45">Payment ref: {pay.reference}</p>}
          </>
        )}
      </div>
      <p className="mt-6 text-sm text-[#fbe9ef]/45">Bookmark this page — it updates by itself.</p>
    </main>
  );
}
