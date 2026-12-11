"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { TextArea, TextField } from "@/components/form/fields";
import Uploader from "@/components/form/Uploader";
import { LoveButton } from "./ui";
import { flattenErrors } from "@/lib/schema";
import { giftSchema, toConfig, type GiftInput } from "@/lib/starlit/schema";
import { DEFAULT_COUPONS, DEFAULT_OPEN, DEFAULT_REASONS, defaultLetter, duration } from "@/lib/starlit/defaults";
import { L, loveConfig } from "@/lib/starlit/config";

type Form = Omit<GiftInput, "consent"> & { consent: boolean; letterText: string };
const KEY = "starlit:draft:v1";
const STEPS = ["The two of you", "Your photos", "Your words", "The little things", "Preview & send"] as const;
const EASE = [0.16, 1, 0.3, 1] as const;

function fresh(): Form {
  return {
    draftId: crypto.randomUUID(),
    buyer: { name: "", email: "", phone: "" },
    to: "",
    from: "",
    start: "",
    occasion: "valentine",
    question: "",
    yesLine: "",
    finale: "",
    letter: [],
    letterText: "",
    moments: [],
    photos: [],
    reasons: [...DEFAULT_REASONS],
    open: DEFAULT_OPEN.map((o) => ({ ...o })),
    coupons: DEFAULT_COUPONS.map((c) => ({ ...c })),
    consent: false,
    sky: "",
  };
}

const toPayload = (f: Form) => ({
  ...f,
  letter: (f.letterText || defaultLetter(f.to)).split(/\n\s*\n|\n/).map((s) => s.trim()).filter(Boolean).slice(0, 6),
  photos: (f.photos ?? []).filter((p) => p.path),
  question: f.question || (f.occasion === "proposal" ? "Will you marry me?" : "Will you be my Valentine?"),
});

export default function GiftWizard() {
  const [f, setF] = useState<Form | null>(null);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const router = useRouter();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s?.f?.draftId) {
          setF({ ...fresh(), ...s.f, consent: false });
          setStep(Math.min(s.step ?? 0, STEPS.length - 1));
          return;
        }
      }
    } catch {}
    setF(fresh());
  }, []);
  useEffect(() => {
    if (!f) return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ f, step }));
      } catch {}
    }, 400);
    return () => clearTimeout(id);
  }, [f, step]);

  const dur = useMemo(() => (f?.start ? duration(f.start) : null), [f?.start]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => (x ? { ...x, [k]: v } : x));

  if (!f) return <div className="min-h-[100svh]" />;
  const target = { draftId: f.draftId };
  const view = (p?: string) => (p ? `/api/uploads/view?draft=${f.draftId}&path=${encodeURIComponent(p)}` : "");
  const durLabel = dur ? `${dur.n} ${dur.u}${dur.n === 1 ? "" : "s"}` : "";
  const nMoments = dur ? Math.max(1, Math.min(12, dur.n)) : 0;

  const validate = (s: number) => {
    const all = giftSchema.safeParse({ ...toPayload(f), consent: true });
    if (all.success) return {};
    const flat = flattenErrors(all.error);
    const prefixes = [["buyer", "to", "from", "start", "occasion"], ["photos"], ["question", "yesLine", "finale", "letter"], ["reasons", "moments", "open", "coupons"], []][s];
    return Object.fromEntries(Object.entries(flat).filter(([k]) => prefixes.some((p) => k === p || k.startsWith(p + "."))));
  };
  const go = (s: number) => {
    setStep(s);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const next = () => {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length) return;
    go(step + 1);
  };

  const preview = () => {
    const p = toPayload(f);
    const g = giftSchema.safeParse({ ...p, consent: true });
    const data = g.success ? g.data : giftSchema.parse({ ...fresh(), ...p, to: p.to || "you", from: p.from || "me", start: p.start || "2026-01-01", buyer: { name: "x", email: "x@x.co" }, consent: true });
    const cfg = toConfig(data, "preview-" + f.draftId.slice(0, 8), data.photos.map((ph) => view(ph.path)), L("/"));
    try {
      localStorage.setItem("starlit:preview", JSON.stringify(cfg));
      sessionStorage.removeItem("x");
    } catch {}
    window.open("/for/preview", "_blank");
  };

  const submit = async () => {
    if (!f.consent) {
      setErrors({ consent: "Please confirm so we can publish the gift" });
      return;
    }
    const all = giftSchema.safeParse({ ...toPayload(f), consent: true });
    if (!all.success) {
      const flat = flattenErrors(all.error);
      const first = Object.keys(flat)[0] ?? "";
      const s = ["buyer", "to", "from", "start"].some((p) => first.startsWith(p)) ? 0 : first.startsWith("photos") ? 1 : first.startsWith("question") || first.startsWith("letter") ? 2 : 3;
      go(s);
      setTimeout(() => setErrors(flat), 50);
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/love/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(all.data) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
      try {
        localStorage.removeItem(KEY);
      } catch {}
      router.push(L(`/pay/${j.id}`));
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-5 pb-40 pt-24 md:px-8 md:pt-28">
      <div className="mb-10">
        <div className="mb-3 flex justify-between text-xs uppercase tracking-[0.2em] text-[#fbe9ef]/50">
          <span>
            Step {step + 1} of {STEPS.length}
          </span>
          <span>Saved on this device</span>
        </div>
        <div className="flex gap-1.5">
          {STEPS.map((s, i) => (
            <button key={s} onClick={() => i < step && go(i)} disabled={i > step} aria-label={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <motion.span className="block h-full bg-gradient-to-r from-[#ff4f86] to-[#ff8fae]" initial={false} animate={{ width: i < step ? "100%" : i === step ? "50%" : "0%" }} />
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.5, ease: EASE }}>
          <h1 className="font-serif text-5xl italic md:text-6xl">{STEPS[step]}</h1>

          {step === 0 && (
            <div className="mt-10 space-y-9">
              <div className="grid gap-8 sm:grid-cols-2">
                <TextField label="Their name" required value={f.to} onChange={(v) => set("to", v)} error={errors["to"]} placeholder="Meera" maxLength={40} />
                <TextField label="Sign it as" required value={f.from} onChange={(v) => set("from", v)} error={errors["from"]} placeholder="Kabir" maxLength={40} />
              </div>
              <div>
                <TextField label="The day it started" required type="date" value={f.start} onChange={(v) => set("start", v)} error={errors["start"]} />
                {dur && (
                  <p className="mt-3 text-[#ff8fae]">
                    ✦ That&apos;s <b>{durLabel}</b> — the sky will say “{durLabel} of us”.
                  </p>
                )}
              </div>
              <div>
                <p className="label mb-3 text-[#fbe9ef]/55">The occasion</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      ["valentine", "Valentine’s", "Ends with “Will you be my Valentine?”"],
                      ["proposal", "Proposal", "Ends with “Will you marry me?” and a YES in the stars"],
                    ] as const
                  ).map(([k, t, d]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => set("occasion", k)}
                      className={`rounded-2xl border p-5 text-left transition-all ${f.occasion === k ? "border-[#ff4f86] bg-[#ff4f86]/10" : "border-white/15 hover:border-white/40"}`}
                    >
                      <span className="text-lg font-semibold">{t}</span>
                      <span className="mt-1 block text-sm text-[#fbe9ef]/60">{d}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 p-5">
                <p className="mb-5 text-sm text-[#fbe9ef]/60">Your details — only for sending you the link. Never shown on the gift.</p>
                <div className="grid gap-8 sm:grid-cols-2">
                  <TextField label="Your name" required value={f.buyer.name} onChange={(v) => set("buyer", { ...f.buyer, name: v })} error={errors["buyer.name"]} />
                  <TextField label="Your email" required type="email" inputMode="email" value={f.buyer.email} onChange={(v) => set("buyer", { ...f.buyer, email: v })} error={errors["buyer.email"]} />
                  <TextField label="WhatsApp number" type="tel" inputMode="tel" value={f.buyer.phone ?? ""} onChange={(v) => set("buyer", { ...f.buyer, phone: v })} error={errors["buyer.phone"]} />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="mt-6 space-y-6">
              <p className="text-[#fbe9ef]/65">Up to six photos of you two. They become a 3D film roll they can wind through. Add a short label and caption to each.</p>
              {(f.photos ?? []).map((p, i) => (
                <div key={i} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-serif text-2xl italic text-[#ff8fae]">Photo {i + 1}</span>
                    <button type="button" className="text-sm text-[#fbe9ef]/50 hover:text-[#ff8fae]" onClick={() => set("photos", f.photos!.filter((_, j) => j !== i))}>
                      Remove
                    </button>
                  </div>
                  <Uploader kind="gift" label="Photo" value={p.path} previewUrl={view(p.path)} target={target} onChange={(v) => set("photos", f.photos!.map((x, j) => (j === i ? { ...x, path: v } : x)))} />
                  <div className="mt-6 grid gap-6 sm:grid-cols-2">
                    <TextField label="Label" value={p.label ?? ""} onChange={(v) => set("photos", f.photos!.map((x, j) => (j === i ? { ...x, label: v } : x)))} placeholder="Goa" maxLength={24} />
                    <TextField label="Caption" value={p.caption ?? ""} onChange={(v) => set("photos", f.photos!.map((x, j) => (j === i ? { ...x, caption: v } : x)))} placeholder="The sunset you made me wait for." maxLength={120} />
                  </div>
                </div>
              ))}
              {(f.photos?.length ?? 0) < 6 && (
                <button
                  type="button"
                  onClick={() => set("photos", [...(f.photos ?? []), { path: "", label: "", caption: "" }])}
                  className="w-full rounded-2xl border border-dashed border-white/20 py-6 font-semibold text-[#fbe9ef]/75 transition-colors hover:border-[#ff4f86] hover:text-white"
                >
                  + Add a photo {f.photos?.length ? `(${f.photos.length}/6)` : ""}
                </button>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="mt-10 space-y-9">
              <TextArea label="Your letter" max={2400} rows={10} value={f.letterText || defaultLetter(f.to)} onChange={(v) => set("letterText", v)} hint="Leave a blank line between paragraphs. It's signed with your name." />
              <TextField
                label="The big question"
                value={f.question ?? ""}
                onChange={(v) => set("question", v)}
                placeholder={f.occasion === "proposal" ? "Will you marry me?" : "Will you be my Valentine?"}
                maxLength={80}
                hint="The No button runs away when they try to press it."
              />
              <TextField label="When they say yes" value={f.yesLine ?? ""} onChange={(v) => set("yesLine", v)} placeholder="I knew it." maxLength={80} />
              <TextField label="The last line" value={f.finale ?? ""} onChange={(v) => set("finale", v)} placeholder={f.occasion === "proposal" ? "Here is to forever." : "Happy Valentine’s Day."} maxLength={80} />
            </div>
          )}

          {step === 3 && (
            <div className="mt-8 space-y-12">
              <section>
                <h2 className="text-xl font-semibold">Twelve reasons</h2>
                <p className="mt-1 text-sm text-[#fbe9ef]/55">Each star in the sky reveals one. Edit them to make them yours.</p>
                <div className="mt-5 space-y-5">
                  {(f.reasons ?? []).map((r, i) => (
                    <TextField key={i} label={`Reason ${i + 1}`} value={r} onChange={(v) => set("reasons", f.reasons!.map((x, j) => (j === i ? v : x)))} maxLength={160} />
                  ))}
                </div>
              </section>
              {nMoments > 0 && (
                <section>
                  <h2 className="text-xl font-semibold">
                    {nMoments} moon{nMoments === 1 ? "" : "s"} — one per {dur!.u}
                  </h2>
                  <p className="mt-1 text-sm text-[#fbe9ef]/55">A memory for the back of each card. Leave blank for a sweet default.</p>
                  <div className="mt-5 space-y-5">
                    {Array.from({ length: nMoments }).map((_, i) => (
                      <TextField
                        key={i}
                        label={`${dur!.u[0].toUpperCase() + dur!.u.slice(1)} ${i + 1}`}
                        value={f.moments?.[i] ?? ""}
                        onChange={(v) => {
                          const m = [...(f.moments ?? [])];
                          while (m.length <= i) m.push("");
                          m[i] = v;
                          set("moments", m);
                        }}
                        maxLength={140}
                      />
                    ))}
                  </div>
                </section>
              )}
              <section>
                <h2 className="text-xl font-semibold">Open when…</h2>
                <div className="mt-5 space-y-6">
                  {(f.open ?? []).map((o, i) => (
                    <div key={i} className="rounded-2xl border border-white/10 p-5">
                      <TextField label="Open when…" value={o.title ?? ""} onChange={(v) => set("open", f.open!.map((x, j) => (j === i ? { ...x, title: v } : x)))} maxLength={40} />
                      <TextArea className="mt-6" label="The letter inside" max={700} rows={4} value={o.text ?? ""} onChange={(v) => set("open", f.open!.map((x, j) => (j === i ? { ...x, text: v } : x)))} />
                    </div>
                  ))}
                </div>
              </section>
              <section>
                <h2 className="text-xl font-semibold">Scratch-off coupons</h2>
                <div className="mt-5 space-y-6">
                  {(f.coupons ?? []).map((c, i) => (
                    <div key={i} className="grid gap-6 rounded-2xl border border-white/10 p-5 sm:grid-cols-2">
                      <TextField label={`Coupon ${i + 1}`} value={c.title ?? ""} onChange={(v) => set("coupons", f.coupons!.map((x, j) => (j === i ? { ...x, title: v } : x)))} maxLength={60} />
                      <TextField label="Small print" value={c.text ?? ""} onChange={(v) => set("coupons", f.coupons!.map((x, j) => (j === i ? { ...x, text: v } : x)))} maxLength={140} />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {step === 4 && (
            <div className="mt-8 space-y-8">
              <div className="rounded-3xl border border-[#ff8fae]/30 bg-gradient-to-br from-[#3a1030]/70 to-transparent p-7">
                <p className="font-serif text-3xl italic">
                  For {f.to || "…"}, from {f.from || "…"}
                </p>
                <p className="mt-2 text-[#fbe9ef]/70">
                  {durLabel ? `${durLabel} of us` : ""} · {f.photos?.filter((p) => p.path).length ?? 0} photos · ends with “{toPayload(f).question}”
                </p>
                <div className="mt-6">
                  <LoveButton variant="ghost" onClick={preview}>
                    Open a live preview
                  </LoveButton>
                </div>
                <p className="mt-3 text-sm text-[#fbe9ef]/50">Opens in a new tab — exactly what they&apos;ll see. Come back here to make changes.</p>
              </div>
              <label className="flex cursor-pointer items-start gap-4 rounded-2xl border border-white/10 p-5">
                <input type="checkbox" checked={f.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#ff4f86]" />
                <span className="text-sm leading-relaxed text-[#fbe9ef]/80">
                  I have the right to use these photos and words, and I&apos;m happy for them to be published on a private Starlit link that I will share.
                </span>
              </label>
              {errors.consent && <p className="text-sm text-[#ff8fae]">{errors.consent}</p>}
              <p className="text-sm text-[#fbe9ef]/55">Next: pay ₹{loveConfig.price} by UPI. Your link goes live as soon as we verify it.</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {err && <p className="mt-8 rounded-xl border border-[#ff8fae]/40 bg-[#ff4f86]/10 p-4 text-sm">{err}</p>}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0610]/85 px-5 py-3 backdrop-blur-xl" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <button type="button" onClick={() => go(step - 1)} disabled={step === 0} className="h-12 px-3 text-sm text-[#fbe9ef]/70 disabled:opacity-0">
            ← Back
          </button>
          <div className="flex items-center gap-2">
            {step >= 1 && step < 4 && (
              <button type="button" onClick={preview} className="hidden h-12 rounded-full px-4 text-sm text-[#ff8fae] hover:bg-white/5 sm:block">
                Preview
              </button>
            )}
            {step < 4 ? (
              <LoveButton onClick={next}>Continue</LoveButton>
            ) : (
              <LoveButton onClick={submit} disabled={busy}>
                {busy ? "Saving…" : `Continue to payment`}
              </LoveButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
