import type { Engine } from "./engine";
import { cropBox, stampText, type Edit } from "./edit";
import type { FrameKind } from "./looks";

/** iPhone browsers refuse canvases above 16,777,216 pixels. */
export const MAX_PIXELS = 16_000_000;

/** Outer size and photo position for a border, for a photo of w x h. */
export function frameLayout(kind: FrameKind, w: number, h: number) {
  const u = Math.min(w, h);
  const [l, t, r, b] = kind === "strip" ? [0.13, 0, 0.13, 0] : kind === "album" ? [0.065, 0.065, 0.065, 0.065] : kind === "instant" ? [0.06, 0.06, 0.06, 0.22] : [0, 0, 0, 0];
  return { W: Math.round(w + (l + r) * u), H: Math.round(h + (t + b) * u), x: Math.round(l * u), y: Math.round(t * u), u };
}

function sideText(c: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, color: string, down = false) {
  c.save();
  c.translate(x, y);
  c.rotate(down ? Math.PI / 2 : -Math.PI / 2);
  c.font = `600 ${px}px ui-monospace, Menlo, monospace`;
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text.split("").join("\u200a"), 0, 0);
  c.restore();
}

function drawFrame(c: CanvasRenderingContext2D, kind: FrameKind, L: ReturnType<typeof frameLayout>, w: number, h: number) {
  const { W, H, x, u } = L;
  const hole = (hx: number, hy: number, hw: number, hh: number, r: number) => { c.beginPath(); c.roundRect(hx, hy, hw, hh, r); c.fill(); };
  if (kind === "strip") {
    const n = Math.max(4, Math.round(h / (0.0735 * u))), step = H / n, hw = 0.064 * u, hh = step * 0.4;
    c.fillStyle = "#dedbd2";
    for (let i = 0; i < n; i++) for (const hx of [x - hw * 1.06, x + w + hw * 0.06]) hole(hx, (i + 0.5) * step - hh / 2, hw, hh, hh * 0.28);
    for (const f of [0.28, 0.82]) sideText(c, "REWIND 400", 0.027 * u, H * f, 0.03 * u, "#c98a3a");
    for (const [f, t] of [[0.17, "12A"], [0.67, "13"]] as const) sideText(c, t, W - 0.027 * u, H * f, 0.03 * u, "#c98a3a");
  } else if (kind === "sprocket") {
    const n = Math.max(4, Math.round(h / (0.11 * u))), step = h / n, hh = step * 0.42, hw = 0.05 * u;
    c.fillStyle = "#070505";
    c.strokeStyle = "rgba(120,45,25,.55)";
    c.lineWidth = 0.003 * u;
    for (let i = 0; i < n; i++) for (const hx of [-hw * 0.45, w - hw * 0.55]) { hole(hx, (i + 0.5) * step - hh / 2, hw, hh, hh * 0.25); c.stroke(); }
  } else if (kind === "album") {
    sideText(c, "FILM 400", W - 0.031 * u, H * 0.78, 0.023 * u, "#8d877c");
    sideText(c, "26", W - 0.031 * u, H * 0.27, 0.023 * u, "#8d877c");
    sideText(c, "26A", 0.031 * u, H * 0.7, 0.023 * u, "#8d877c", true);
  }
}

// seven-segment digits: top, top-left, top-right, middle, bottom-left, bottom-right, bottom
const SEG: Record<string, string> = { 0: "1110111", 1: "0010010", 2: "1011101", 3: "1011011", 4: "0111010", 5: "1101011", 6: "1101111", 7: "1010010", 8: "1111111", 9: "1111011" };
const LINES = [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 1, 0, 2], [1, 1, 1, 2], [0, 2, 1, 2]];

function drawStamp(c: CanvasRenderingContext2D, text: string, right: number, bottom: number, u: number) {
  const s = 0.0165 * u, gap = s * 0.75, wide = (ch: string) => (ch === " " ? s * 0.55 : ch === "'" ? s * 0.35 : s) + gap;
  let x = right - [...text].reduce((n, ch) => n + wide(ch), 0);
  const y = bottom - 2 * s;
  c.save();
  c.lineCap = "round";
  c.beginPath();
  for (const ch of text) {
    if (ch === "'") { c.moveTo(x, y); c.lineTo(x - s * 0.1, y + s * 0.45); }
    else if (SEG[ch]) LINES.forEach(([a, b, d, e], i) => {
      if (SEG[ch][i] !== "1") return;
      const g = 0.13, dx = d - a, dy = e - b;
      c.moveTo(x + (a + dx * g) * s, y + (b + dy * g) * s);
      c.lineTo(x + (d - dx * g) * s, y + (e - dy * g) * s);
    });
    x += wide(ch);
  }
  c.shadowColor = "rgba(255,60,20,.95)";
  c.shadowBlur = s * 0.9;
  c.strokeStyle = "rgba(255,70,35,.75)";
  c.lineWidth = s * 0.3;
  c.stroke();
  c.shadowBlur = 0;
  c.strokeStyle = "#ffb48a";
  c.lineWidth = s * 0.14;
  c.stroke();
  c.restore();
}

/** Draws the finished picture (photo, border, date) with at most `maxPixels` pixels. */
export function compose(engine: Engine, out: HTMLCanvasElement, e: Edit, o: { maxPixels: number; maxSide?: number; tag?: string; seed?: number; date?: Date }) {
  const [sw, sh] = engine.size;
  const box = cropBox(e.crop, sw, sh);
  const full = frameLayout(e.frame, box.w, box.h);
  const side = Math.min(o.maxSide ?? Infinity, engine.maxSide);
  const k = Math.min(1, Math.sqrt(o.maxPixels / (full.W * full.H)), side / Math.max(full.W, full.H));
  const w = Math.max(1, Math.round(box.w * k)), h = Math.max(1, Math.round(box.h * k));
  const L = frameLayout(e.frame, w, h);
  if (out.width !== L.W) out.width = L.W;
  if (out.height !== L.H) out.height = L.H;
  const c = out.getContext("2d")!;
  c.fillStyle = e.frame === "strip" ? "#120d0c" : e.frame === "album" ? "#ebe8df" : "#f4f2ec";
  c.fillRect(0, 0, L.W, L.H);
  engine.drawTo(c, e, L.x, L.y, w, h, { tag: o.tag, seed: o.seed });
  drawFrame(c, e.frame, L, w, h);
  if (e.stamp) drawStamp(c, stampText(o.date ?? new Date()), L.x + w - 0.07 * L.u, L.y + h - 0.06 * L.u, L.u);
}
