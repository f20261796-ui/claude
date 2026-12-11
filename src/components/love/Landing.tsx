"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LoveButton } from "./ui";
import { L, loveConfig } from "@/lib/starlit/config";

const EASE = [0.16, 1, 0.3, 1] as const;
const up = (d = 0) => ({ initial: { opacity: 0, y: 30 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-10% 0px" }, transition: { duration: 0.9, ease: EASE, delay: d } });

const CHAPTERS: [string, string, string][] = [
  ["♥", "Hold to open", "It starts locked. They press and hold a glowing heart until the sky opens."],
  ["⏱", "A live counter", "Every day, hour, minute and second since you got together — still ticking."],
  ["✉", "Your letter", "Written in your words, signed with your name."],
  ["☾", "A moon for every month", "Cards that wax to a full moon, each with a memory on the back."],
  ["🎞", "Your photos, on film", "A 3D film roll of your pictures they can wind and hold up to the light."],
  ["✿", "A lily that never wilts", "Ninety thousand points of light that bloom when they touch it."],
  ["✉︎", "Open when…", "Four little letters for the days you can't be there."],
  ["✦", "Scratch & win", "Three coupons from you, hidden under gold foil."],
  ["★", "Twelve reasons", "Twelve stars. Each one is a reason. Light them all and watch."],
  ["✎", "Draw a constellation", "Whatever they draw turns into stars in the sky."],
  ["♪", "Write a song", "They write one line, a little robot sings it and the sky tears open."],
  ["?", "The question", "“Will you be my Valentine?” The No button runs away. Then fireworks."],
];

const FAQ: [string, string][] = [
  ["How long does it take?", "Fill the form in about 10 minutes. After we verify your UPI payment your link goes live — you'll see it on your status page, usually within a few hours."],
  ["Does it work on phones?", "Yes — it's made for phones first. It also works beautifully on laptops."],
  ["Is it private?", "Your gift gets a private, unguessable link. It isn't listed anywhere or shown on search engines. Only people you send it to can open it."],
  ["What if we've only been together a few weeks — or many years?", "The whole sky adapts: “3 weeks of us”, “8 months of us”, “4 years of us”, with the right number in the stars and the right number of moons. And it keeps counting after you send it."],
  ["Can I see my gift before paying?", "Yes. There's a live preview button in the form — you see exactly what they'll see."],
  ["What about proposals?", "Pick “Proposal” and it ends with “Will you marry me?” (or your own words), and a big YES in the sky."],
];

export default function LoveLanding() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <main className="relative">
      {/* HERO */}
      <section className="relative mx-auto grid min-h-[100svh] max-w-6xl items-center gap-10 px-5 pb-16 pt-28 md:grid-cols-2 md:px-10">
        <div>
          <motion.p className="mb-5 text-sm uppercase tracking-[0.25em] text-[#ff8fae]" {...up(0.1)}>
            A gift they&apos;ll never forget
          </motion.p>
          <motion.h1 className="font-serif text-[15vw] italic leading-[0.9] tracking-tight md:text-[5.6vw]" {...up(0.2)}>
            Write your love story <span className="text-[#ff8fae]">in the stars.</span>
          </motion.h1>
          <motion.p className="mt-6 max-w-md text-lg leading-relaxed text-[#fbe9ef]/75" {...up(0.35)}>
            A cinematic little website made just for your person — your photos, your words, your story. It ends with the question.
          </motion.p>
          <motion.div className="mt-9 flex flex-wrap items-center gap-3" {...up(0.5)}>
            <LoveButton href={L("/create")}>Make yours — ₹{loveConfig.price}</LoveButton>
            <LoveButton href="/for/demo" external variant="ghost">
              See a demo
            </LoveButton>
          </motion.div>
          <motion.p className="mt-5 text-sm text-[#fbe9ef]/45" {...up(0.6)}>
            Pay by UPI · Live preview before you pay · Works on any phone
          </motion.p>
        </div>

        <motion.div className="relative mx-auto" initial={{ opacity: 0, y: 60, rotate: 6 }} animate={{ opacity: 1, y: 0, rotate: -3 }} transition={{ duration: 1.4, ease: EASE, delay: 0.3 }}>
          <div className="absolute -inset-10 rounded-full bg-[#ff4f86]/25 blur-[80px]" aria-hidden />
          <div className="relative w-[270px] rounded-[2.6rem] border border-white/15 bg-black p-2.5 shadow-2xl md:w-[320px]" style={{ animation: "floaty 7s ease-in-out infinite" }}>
            <div className="relative aspect-[9/19] overflow-hidden rounded-[2.1rem] bg-[#0b0610]">
              <iframe src="/for/demo" title="Demo gift" loading="lazy" className="absolute inset-0 h-full w-full" />
              <div className="pointer-events-none absolute left-1/2 top-2 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
            </div>
          </div>
          <p className="mt-5 text-center text-sm text-[#fbe9ef]/50">↑ It&apos;s live. Press and hold the heart.</p>
        </motion.div>
      </section>

      {/* HOW */}
      <section className="mx-auto max-w-6xl px-5 py-24 md:px-10">
        <motion.h2 className="font-serif text-5xl italic md:text-7xl" {...up()}>
          Three steps to <span className="text-[#ff8fae]">their sky.</span>
        </motion.h2>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {[
            ["01", "Tell your story", "Your names, the day it started, up to six photos, a letter and the little things only you know."],
            ["02", "Preview & pay", `See exactly what they'll see. Then pay ₹${loveConfig.price} by any UPI app.`],
            ["03", "Send the link", "We verify and publish it. Send it to them — and watch them hold the heart."],
          ].map(([n, t, d], i) => (
            <motion.div key={n} {...up(i * 0.1)} className="rounded-3xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur-sm">
              <span className="font-serif text-6xl italic text-[#ff8fae]">{n}</span>
              <h3 className="mt-6 text-2xl font-semibold">{t}</h3>
              <p className="mt-3 leading-relaxed text-[#fbe9ef]/65">{d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CHAPTERS */}
      <section className="mx-auto max-w-6xl px-5 py-24 md:px-10">
        <motion.p className="text-sm uppercase tracking-[0.25em] text-[#ff8fae]" {...up()}>
          What&apos;s inside
        </motion.p>
        <motion.h2 className="mt-4 max-w-3xl font-serif text-5xl italic md:text-7xl" {...up(0.1)}>
          Eleven chapters, one sky, written by you.
        </motion.h2>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHAPTERS.map(([ic, t, d], i) => (
            <motion.div
              key={t}
              {...up((i % 3) * 0.08)}
              whileHover={{ y: -6 }}
              className="group rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent p-6 transition-colors hover:border-[#ff8fae]/40"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff4f86]/15 text-2xl text-[#ff8fae]">{ic}</span>
              <h3 className="mt-5 text-xl font-semibold">{t}</h3>
              <p className="mt-2 leading-relaxed text-[#fbe9ef]/60">{d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ADAPTS */}
      <section className="mx-auto max-w-6xl px-5 py-24 text-center md:px-10">
        <motion.h2 className="font-serif text-5xl italic leading-tight md:text-7xl" {...up()}>
          <span className="text-[#fbe9ef]/40">3 weeks.</span> 8 months. <span className="text-[#ff8fae]">4 years.</span>
        </motion.h2>
        <motion.p className="mx-auto mt-6 max-w-xl text-lg text-[#fbe9ef]/70" {...up(0.15)}>
          The whole sky adapts to your story — the title, the number drawn in the stars, one moon for every month. And it keeps counting long after you send it.
        </motion.p>
      </section>

      {/* PRICE */}
      <section className="mx-auto max-w-3xl px-5 py-24 md:px-10">
        <motion.div {...up()} className="relative overflow-hidden rounded-[2.5rem] border border-[#ff8fae]/30 bg-gradient-to-br from-[#3a1030] to-[#150a1f] p-8 text-center md:p-14">
          <div aria-hidden className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#ff4f86]/30 blur-[90px]" />
          <p className="relative text-sm uppercase tracking-[0.25em] text-[#ff8fae]">One sky, forever theirs</p>
          <p className="relative mt-4 font-serif text-[28vw] italic leading-none md:text-[10rem]">₹{loveConfig.price}</p>
          <ul className="relative mx-auto mt-6 grid max-w-md gap-2 text-left text-[#fbe9ef]/80 sm:grid-cols-2">
            {["Private link", "Up to 6 photos", "Live preview first", "All 11 chapters", "Valentine or proposal", "No subscription"].map((x) => (
              <li key={x} className="flex items-center gap-2">
                <span className="text-[#ff8fae]">✦</span>
                {x}
              </li>
            ))}
          </ul>
          <div className="relative mt-9">
            <LoveButton href={L("/create")}>Make their sky</LoveButton>
          </div>
        </motion.div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-24 md:px-10">
        <h2 className="font-serif text-5xl italic md:text-6xl">Questions</h2>
        <div className="mt-10">
          {FAQ.map(([q, a], i) => (
            <div key={q} className="border-b border-white/10">
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-6 py-6 text-left">
                <span className={`text-lg font-medium md:text-xl ${open === i ? "text-[#ff8fae]" : ""}`}>{q}</span>
                <span className={`text-2xl transition-transform ${open === i ? "rotate-45 text-[#ff8fae]" : ""}`}>+</span>
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pb-6 leading-relaxed text-[#fbe9ef]/65">
                    {a}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>

      {/* FINAL */}
      <section className="mx-auto max-w-4xl px-5 pb-32 pt-10 text-center md:px-10">
        <motion.h2 className="font-serif text-6xl italic leading-[0.95] md:text-8xl" {...up()}>
          Some things deserve more than a text.
        </motion.h2>
        <motion.div className="mt-10" {...up(0.2)}>
          <LoveButton href={L("/create")}>Write it in the stars</LoveButton>
        </motion.div>
      </section>
    </main>
  );
}
