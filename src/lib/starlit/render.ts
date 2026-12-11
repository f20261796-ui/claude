import "server-only";
import { STARLIT_TEMPLATE } from "./template";
import type { StarlitConfig } from "./schema";

const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Serialises config into a <script> safely: no "</script>" or HTML comment can break out. */
const safeJson = (v: unknown) =>
  JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export function renderGift(cfg: StarlitConfig | null, opts: { noindex?: boolean; fromStorage?: boolean } = {}) {
  const title = cfg ? `For ${cfg.to}` : "For you";
  const meta = [
    `<meta name="description" content="${escHtml(cfg ? `A little sky, made for ${cfg.to}.` : "A little sky, made for you.")}">`,
    `<meta property="og:title" content="${escHtml(title)} ✦">`,
    `<meta property="og:description" content="Hold the heart to open it.">`,
    opts.noindex !== false ? `<meta name="robots" content="noindex">` : "",
  ].join("\n");
  const inject = opts.fromStorage
    ? `<script>try{window.STARLIT=JSON.parse(localStorage.getItem('starlit:preview')||'{}')}catch(e){window.STARLIT={}}</script>`
    : `<script>window.STARLIT=${safeJson(cfg)}</script>`;
  return STARLIT_TEMPLATE.replace("<title>__TITLE__</title>", `<title>${escHtml(title)}</title>`)
    .replace("__META__", meta)
    .replace('<script type="module">', `${inject}\n<script type="module">`);
}

export function htmlResponse(html: string, status = 200) {
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": status === 200 ? "public, max-age=0, s-maxage=60" : "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    },
  });
}
