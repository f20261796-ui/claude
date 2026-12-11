import type { Metadata } from "next";
import Link from "next/link";
import { Sky, StarlitMark } from "@/components/love/ui";
import { L, loveConfig } from "@/lib/starlit/config";

export const metadata: Metadata = {
  title: { default: "Starlit — write your love story in the stars", template: "%s — Starlit" },
  description: "A cinematic little website made for your person: your photos, your words, your story — ending with the big question.",
  openGraph: { title: "Starlit ✦ write your love story in the stars", description: "A gift website for your person. Hold the heart to open it.", type: "website" },
  icons: { icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><text y='26' font-size='26'>✦</text></svg>" },
};

export default function LoveLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-[100svh] text-[#fbe9ef]" style={{ background: "#0b0610" }}>
      <Sky />
      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 py-4 md:px-10">
        <Link href={L("/")} className="rounded-full bg-[#0b0610]/40 px-3 py-1.5 backdrop-blur-md">
          <StarlitMark className="text-2xl" />
        </Link>
        <Link
          href={L("/create")}
          className="rounded-full bg-[#ff4f86] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_30px_-6px_rgba(255,79,134,.8)] transition-transform hover:scale-105"
        >
          Make yours
        </Link>
      </header>
      {children}
      <footer className="relative border-t border-white/10 px-5 py-10 text-center text-sm text-[#fbe9ef]/50 md:px-10">
        <StarlitMark className="text-xl text-[#fbe9ef]/80" />
        <p className="mt-2">Love stories, written in starlight.</p>
        <p className="mt-4">
          <a href={loveConfig.instagram} target="_blank" rel="noopener" className="hover:text-[#ff8fae]">
            Instagram ↗
          </a>
        </p>
      </footer>
    </div>
  );
}
