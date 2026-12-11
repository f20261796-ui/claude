import { getAdmin } from "@/lib/auth";
import { previewConfig } from "@/lib/starlit/data";
import { renderGift, htmlResponse } from "@/lib/starlit/render";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdmin())) return new Response("Not authorized", { status: 401 });
  const { id } = await params;
  const cfg = await previewConfig(id);
  if (!cfg) return new Response("Not found", { status: 404 });
  const res = htmlResponse(renderGift(cfg));
  res.headers.set("cache-control", "no-store");
  return res;
}
