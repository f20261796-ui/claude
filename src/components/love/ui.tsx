"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Twinkling CSS starfield + soft nebula glow (deterministic, no hydration mismatch). */
export function Sky({ density = 90 }: { density?: number }) {
  const [stars, setStars] = useState<{ x: number; y: number; s: number; d: number }[]>([]);
  useEffect(() => {
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    setStars(Array.from({ length: density }, () => ({ x: r() * 100, y: r() * 100, s: r() * 1.8 + 0.6, d: r() * 4 })));
  }, [density]);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" style={{ background: "radial-gradient(80% 60% at 80% 10%, #3a1030 0%, transparent 60%), radial-gradient(70% 50% at 10% 90%, #1c1040 0%, transparent 60%), #0b0610" }}>
      {stars.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: 0.7, animation: `twinkle ${3 + s.d}s ease-in-out ${s.d}s infinite` }}
        />
      ))}
    </div>
  );
}

export function LoveButton({
  href,
  children,
  variant = "pink",
  external,
  onClick,
  type = "button",
  disabled,
  className = "",
}: {
  href?: string;
  children: React.ReactNode;
  variant?: "pink" | "ghost";
  external?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  const cls = `group relative inline-flex h-14 items-center justify-center gap-2 overflow-hidden rounded-full px-8 font-sans text-[15px] font-semibold transition-all duration-300 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${
    variant === "pink"
      ? "bg-gradient-to-r from-[#ff4f86] to-[#ff8fae] text-white shadow-[0_10px_40px_-8px_rgba(255,79,134,0.7)] hover:shadow-[0_14px_50px_-6px_rgba(255,79,134,0.9)]"
      : "border border-[#ffd3e1]/30 text-[#ffd3e1] hover:border-[#ffd3e1]/70 hover:bg-white/5"
  } ${className}`;
  const inner = (
    <>
      <span className="relative">{children}</span>
      <span aria-hidden className="relative transition-transform duration-300 group-hover:translate-x-1">→</span>
    </>
  );
  if (href)
    return external ? (
      <a href={href} target="_blank" rel="noopener" className={cls}>
        {inner}
      </a>
    ) : (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cls}>
      {inner}
    </button>
  );
}

export function StarlitMark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-serif italic tracking-tight ${className}`}>
      Starlit<span className="not-italic text-[#ff4f86]"> ✦</span>
    </span>
  );
}
