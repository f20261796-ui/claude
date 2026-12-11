"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { TextField } from "@/components/form/fields";
import Uploader from "@/components/form/Uploader";
import { CopyButton } from "@/components/pay/PaymentClient";
import { LoveButton } from "./ui";
import { siteConfig } from "@/lib/config";
import { L, loveConfig } from "@/lib/starlit/config";

function upi(note: string) {
  const p = new URLSearchParams({ pa: siteConfig.upiId, pn: siteConfig.upiName, am: loveConfig.price.toFixed(2), cu: "INR", tn: note });
  return `upi://pay?${p.toString().replace(/\+/g, "%20")}`;
}

export default function LovePay({ orderId, refCode, to, rejectedNote }: { orderId: string; refCode: string; to: string; rejectedNote?: string | null }) {
  const [reference, setReference] = useState("");
  const [shot, setShot] = useState("");
  const [err, setErr] = useState("");
  const [fieldErr, setFieldErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [mobile, setMobile] = useState(false);
  const router = useRouter();
  useEffect(() => setMobile(/android|iphone|ipad|ipod/i.test(navigator.userAgent)), []);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => router.push(L(`/status/${orderId}`)), 3200);
    return () => clearTimeout(id);
  }, [done, router, orderId]);

  const submit = async () => {
    setErr("");
    setFieldErr("");
    const ref = reference.trim().toUpperCase().replace(/\s+/g, "");
    if (!/^[A-Z0-9]{6,40}$/.test(ref)) {
      setFieldErr("Enter the UPI transaction ID / UTR (usually 12 digits) from your payment app.");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/love/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, reference: ref, screenshotPath: shot }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "Couldn't submit payment.");
      setDone(true);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-5 pb-28 pt-28 md:px-10">
      <AnimatePresence mode="wait">
        {done ? (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex min-h-[60svh] flex-col items-center justify-center text-center">
            <motion.span className="text-7xl" initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ duration: 0.8 }}>
              ♥
            </motion.span>
            <h1 className="mt-6 font-serif text-5xl italic md:text-6xl">Payment submitted.</h1>
            <p className="mt-4 max-w-md text-[#fbe9ef]/70">We&apos;re verifying it now. Taking you to your status page — your link will appear there.</p>
          </motion.div>
        ) : (
          <motion.div key="pay" exit={{ opacity: 0 }}>
            <p className="text-sm uppercase tracking-[0.25em] text-[#ff8fae]">Last step · {refCode}</p>
            <h1 className="mt-4 font-serif text-5xl italic leading-[0.95] md:text-7xl">
              ₹{loveConfig.price} and {to}&apos;s sky <span className="text-[#ff8fae]">is ready.</span>
            </h1>
            {rejectedNote !== undefined && (
              <div className="mt-8 rounded-2xl border border-[#ff8fae]/40 bg-[#ff4f86]/10 p-5 text-sm">
                <b className="text-[#ff8fae]">We couldn&apos;t verify your last payment.</b>
                <p className="mt-1 text-[#fbe9ef]/80">{rejectedNote || "Please check the reference number and submit again."}</p>
              </div>
            )}
            <div className="mt-12 grid gap-10 md:grid-cols-2">
              <div className="mx-auto w-full max-w-[380px] rounded-[2rem] bg-[#fff7f9] p-5 text-[#2a0f1c] shadow-[0_30px_100px_-30px_rgba(255,79,134,.8)]">
                <div className="flex justify-between text-sm">
                  <span className="uppercase tracking-widest text-[#2a0f1c]/60">Scan to pay</span>
                  <b>₹{loveConfig.price}.00</b>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={siteConfig.qrImage} alt={`UPI QR code to pay ${siteConfig.upiName}`} className="mt-3 aspect-square w-full rounded-2xl bg-white [image-rendering:pixelated]" />
                <p className="mt-3 text-center text-sm font-medium">{siteConfig.upiName}</p>
                <div className="mt-3 flex items-center justify-between gap-2 rounded-full bg-[#2a0f1c] p-1.5 pl-4 text-white">
                  <span className="truncate font-mono text-sm">{siteConfig.upiId}</span>
                  <CopyButton text={siteConfig.upiId} label="Copy" />
                </div>
                {mobile && (
                  <a href={upi(`STARLIT ${refCode}`)} className="mt-3 flex h-12 items-center justify-center rounded-full bg-[#ff4f86] font-semibold text-white">
                    Pay with UPI app ↗
                  </a>
                )}
                <a href={siteConfig.qrImage} download="starlit-payment-qr.png" className="mt-2 flex h-11 items-center justify-center rounded-full border border-[#2a0f1c]/20 text-sm font-semibold">
                  Save QR to gallery
                </a>
              </div>
              <div>
                <ol className="space-y-3 text-[#fbe9ef]/85">
                  {[`Scan the QR with any UPI app and pay ₹${loveConfig.price}.`, "Copy the UPI transaction ID (UTR) from the payment details.", "Paste it below, add a screenshot, and submit."].map((t, i) => (
                    <li key={t} className="flex gap-4">
                      <span className="font-serif text-2xl italic text-[#ff8fae]">{i + 1}</span>
                      <span className="pt-1.5">{t}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-8 space-y-8 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
                  <TextField label="UPI transaction ID / UTR" required value={reference} onChange={(v) => setReference(v.toUpperCase())} error={fieldErr} placeholder="e.g. 412345678901" maxLength={40} autoComplete="off" />
                  <Uploader kind="giftpay" label="Payment screenshot" hint="Recommended — helps us verify faster" value={shot} onChange={setShot} target={{ orderId }} />
                  {err && <p className="rounded-xl border border-[#ff8fae]/40 bg-[#ff4f86]/10 p-3 text-sm">{err}</p>}
                  <LoveButton onClick={submit} disabled={busy}>
                    {busy ? "Submitting…" : "Submit payment"}
                  </LoveButton>
                  <p className="text-xs leading-relaxed text-[#fbe9ef]/45">
                    We check every payment by hand against our UPI account. Submitting doesn&apos;t mark it as paid — you&apos;ll see the status update on the next page.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
