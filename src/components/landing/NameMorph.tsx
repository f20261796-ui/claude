"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Type your name, watch it assemble. Thousands of holographic particles fly
 * into the letters of whatever is typed (or cycle through sample names until
 * then). The pointer scatters them; they settle back.
 */
const SAMPLES = ["Aarav.", "Zoya.", "Kabir.", "Meera.", "You."];

type P = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; h: number; s: number };

export default function NameMorph() {
  const host = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [name, setName] = useState("");
  const target = useRef<(t: string) => void>(() => {});

  useEffect(() => {
    const cv = canvasRef.current!;
    const ctx = cv.getContext("2d")!;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const off = document.createElement("canvas");
    const octx = off.getContext("2d", { willReadFrequently: true })!;
    const probe = document.createElement("span");
    probe.className = "display";
    probe.style.position = "absolute";
    probe.style.visibility = "hidden";
    host.current!.appendChild(probe);
    const family = getComputedStyle(probe).fontFamily;
    probe.remove();

    let W = 0, H = 0;
    const MAX = coarse ? 2200 : 5600;
    const ps: P[] = [];
    const mouse = { x: -9999, y: -9999 };
    let raf = 0, visible = true;

    const resize = () => {
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      target.current(current);
    };

    let current = SAMPLES[0];
    target.current = (text: string) => {
      current = text || " ";
      if (!W) return;
      const step = coarse ? 5 : 4;
      off.width = Math.ceil(W / step); off.height = Math.ceil(H / step);
      octx.clearRect(0, 0, off.width, off.height);
      let size = off.height * 0.82;
      octx.font = `400 ${size}px ${family}`;
      const w = octx.measureText(current).width;
      if (w > off.width * 0.92) size *= (off.width * 0.92) / w;
      octx.font = `400 ${size}px ${family}`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.fillStyle = "#fff";
      octx.fillText(current, off.width / 2, off.height * 0.54);
      const data = octx.getImageData(0, 0, off.width, off.height).data;
      const pts: [number, number][] = [];
      for (let y = 0; y < off.height; y++)
        for (let x = 0; x < off.width; x++) if (data[(y * off.width + x) * 4 + 3] > 120) pts.push([x * step + step / 2, y * step + step / 2]);
      // shuffle so particles swap targets organically
      for (let i = pts.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [pts[i], pts[j]] = [pts[j], pts[i]];
      }
      const n = Math.min(MAX, Math.max(pts.length, 1));
      while (ps.length < n)
        ps.push({ x: Math.random() * W, y: H + 20, vx: 0, vy: 0, tx: 0, ty: 0, h: Math.random(), s: 1.1 + Math.random() * 1.2 });
      ps.length = n;
      ps.forEach((p, i) => {
        const t = pts[i % pts.length] ?? [W / 2, H / 2];
        p.tx = t[0] + (Math.random() - 0.5) * 1.5;
        p.ty = t[1] + (Math.random() - 0.5) * 1.5;
        p.vx += (Math.random() - 0.5) * 6;
        p.vy += (Math.random() - 0.5) * 6;
      });
    };

    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(cv);
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const leave = () => (mouse.x = mouse.y = -9999);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerleave", leave);

    // holographic palette: pearl cyan → lilac → peach → volt
    const col = (h: number, a: number) => {
      const stops = [[110, 232, 255], [178, 140, 255], [255, 170, 140], [212, 255, 58], [120, 200, 255]];
      const f = ((h % 1) + 1) % 1 * (stops.length - 1);
      const i = Math.floor(f), k = f - i;
      const A = stops[i], B = stops[Math.min(i + 1, stops.length - 1)];
      return `rgba(${A[0] + (B[0] - A[0]) * k | 0},${A[1] + (B[1] - A[1]) * k | 0},${A[2] + (B[2] - A[2]) * k | 0},${a})`;
    };

    const t0 = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (const p of ps) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 9000) {
          const f = (1 - d2 / 9000) * 3.2;
          const d = Math.sqrt(d2) + 0.01;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
        p.vx += (p.tx - p.x) * 0.045;
        p.vy += (p.ty - p.y) * 0.045;
        p.vx *= 0.82;
        p.vy *= 0.82;
        p.x += p.vx;
        p.y += p.vy;
        const sp = Math.min(1, Math.hypot(p.vx, p.vy) / 6);
        ctx.fillStyle = col(p.h * 0.5 + p.x / W * 0.6 + t * 0.05, 0.8 + sp * 0.2);
        ctx.fillRect(p.x, p.y, p.s + sp * 1.4, p.s);
      }
      ctx.globalCompositeOperation = "source-over";
    };
    resize();
    raf = requestAnimationFrame(frame);
    if (reduced) ps.forEach((p) => ((p.x = p.tx), (p.y = p.ty)));

    // cycle sample names until the visitor types their own
    let k = 0;
    const cycle = window.setInterval(() => {
      if (typed.current) return;
      k = (k + 1) % SAMPLES.length;
      target.current(SAMPLES[k]);
    }, 2600);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(cycle);
      ro.disconnect();
      io.disconnect();
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerleave", leave);
    };
  }, []);

  const typed = useRef(false);
  useEffect(() => {
    typed.current = name.trim().length > 0;
    if (typed.current) target.current(name.trim());
  }, [name]);

  return (
    <div ref={host} className="relative">
      <canvas
        ref={canvasRef}
        className="block h-[34svh] min-h-[220px] w-full md:h-[44svh]"
        role="img"
        aria-label={name.trim() ? `${name.trim()}, drawn in particles` : "Sample names drawn in particles"}
      />
      <label className="mx-auto mt-6 flex max-w-md items-center gap-3 rounded-full border border-bone/20 bg-ink-2/80 py-2 pl-6 pr-2 backdrop-blur focus-within:border-blood">
        <span className="sr-only">Type your name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 18))}
          placeholder="Type your name"
          className="h-11 min-w-0 flex-1 bg-transparent text-base text-bone outline-none placeholder:text-bone/35"
          autoComplete="given-name"
          data-cursor="Type"
        />
        <span className="label hidden shrink-0 rounded-full bg-bone/10 px-4 py-3 text-[10px] text-bone/70 sm:block">Preview</span>
      </label>
    </div>
  );
}
