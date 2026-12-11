import { renderGift, htmlResponse } from "@/lib/starlit/render";
import { getPublishedGift } from "@/lib/starlit/data";
import { demoConfig } from "@/lib/starlit/demo";
import { loveConfig, L } from "@/lib/starlit/config";
import { isSupabaseConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const notFound = () =>
  htmlResponse(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not here yet</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0e0710;color:#ffd3e1;font-family:Georgia,serif;text-align:center;padding:24px"><div><p style="font-size:40px;font-style:italic;margin:0">This sky isn’t open yet.</p><p style="font-family:system-ui;opacity:.7">If someone made you a gift, it may still be on its way.</p></div></body>`,
    404,
  );

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = loveConfig.siteUrl + L("/");
  if (slug === "demo") return htmlResponse(renderGift(demoConfig(brand), { noindex: false }));
  // live preview while filling the form: config comes from this browser's localStorage
  if (slug === "preview") return htmlResponse(renderGift(null, { fromStorage: true }));
  if (!isSupabaseConfigured()) return notFound();
  const cfg = await getPublishedGift(slug);
  if (!cfg) return notFound();
  return htmlResponse(renderGift({ ...cfg, brandUrl: brand }));
}
