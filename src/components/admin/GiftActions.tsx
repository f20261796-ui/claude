"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { approveGiftPayment, deleteGiftAction, publishGiftAction, rejectGiftPayment, unpublishGiftAction } from "@/app/admin/gift-actions";

type R = { ok: boolean; message?: string; error?: string };
const btn = "label rounded-full px-4 py-2.5 text-[10px] transition-opacity disabled:opacity-40";

function useAct() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  const run = (fn: () => Promise<R>) =>
    start(async () => {
      try {
        const r = await fn();
        setMsg({ ok: r.ok, text: (r.ok ? r.message : r.error) ?? "" });
        router.refresh();
      } catch (e) {
        if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
        setMsg({ ok: false, text: (e as Error).message });
      }
    });
  return { pending, msg, run };
}

export function GiftPaymentActions({ paymentId, status }: { paymentId: string; status: string }) {
  const { pending, msg, run } = useAct();
  const [rej, setRej] = useState(false);
  const [note, setNote] = useState("");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && (
          <button disabled={pending} className={`${btn} bg-emerald-400 text-ink`} onClick={() => confirm("Checked this payment in your UPI/bank app? Approve & publish?") && run(() => approveGiftPayment(paymentId))}>
            {pending ? "Working…" : "Approve & publish"}
          </button>
        )}
        {status !== "rejected" && !rej && (
          <button disabled={pending} className={`${btn} border border-[#ff6b6f]/60 text-[#ff6b6f]`} onClick={() => setRej(true)}>
            Reject
          </button>
        )}
      </div>
      {rej && (
        <div className="space-y-2">
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason shown to the buyer" rows={2} maxLength={500} className="w-full rounded-xl border border-line bg-ink p-3 text-sm outline-none focus:border-blood" />
          <div className="flex gap-2">
            <button disabled={pending} className={`${btn} bg-[#ff6b6f] text-ink`} onClick={() => { run(() => rejectGiftPayment(paymentId, note)); setRej(false); }}>
              Confirm reject
            </button>
            <button className={`${btn} text-bone/60`} onClick={() => setRej(false)}>Cancel</button>
          </div>
        </div>
      )}
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-400" : "text-[#ff6b6f]"}`}>{msg.text}</p>}
    </div>
  );
}

export function GiftPublishActions({ orderId, canPublish, isPublished }: { orderId: string; canPublish: boolean; isPublished: boolean }) {
  const { pending, msg, run } = useAct();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {isPublished ? (
          <>
            <button disabled={pending} className={`${btn} bg-bone text-ink`} onClick={() => run(() => publishGiftAction(orderId))}>Regenerate</button>
            <button disabled={pending} className={`${btn} border border-bone/30`} onClick={() => confirm("Take this gift offline?") && run(() => unpublishGiftAction(orderId))}>Unpublish</button>
          </>
        ) : (
          <button disabled={pending || !canPublish} className={`${btn} bg-blood text-bone`} onClick={() => run(() => publishGiftAction(orderId))}>Publish</button>
        )}
      </div>
      {!canPublish && <p className="text-xs text-bone/45">Publishing unlocks once a payment is approved.</p>}
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-400" : "text-[#ff6b6f]"}`}>{msg.text}</p>}
    </div>
  );
}

export function GiftDelete({ orderId }: { orderId: string }) {
  const { pending, msg, run } = useAct();
  return (
    <div>
      <button disabled={pending} className={`${btn} border border-[#ff6b6f]/50 text-[#ff6b6f]`} onClick={() => prompt("Type DELETE to remove this order, its photos and page.") === "DELETE" && run(() => deleteGiftAction(orderId))}>
        {pending ? "Deleting…" : "Delete order"}
      </button>
      {msg && !msg.ok && <p className="mt-2 text-sm text-[#ff6b6f]">{msg.text}</p>}
    </div>
  );
}
