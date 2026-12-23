import { ADJUST, EFFECTS, FRAMES, OVERLAYS, getLook, type AdjustId, type EffectId, type FrameKind, type OverlayId } from "./looks.ts";

export type Crop = { ratio: number; rot: 0 | 1 | 2 | 3; flip: boolean; zoom: number; cx: number; cy: number };
/** Everything that makes up a look, without the photo-specific crop. Saved as a "mix". */
export type Style = {
  filter: string | null;
  filterAmt: number;
  lens: string | null;
  lensAmt: number;
  adjust: Record<AdjustId, number>;
  overlay: OverlayId | null;
  overlayAmt: number;
  effect: EffectId | null;
  effectAmt: number;
  frame: FrameKind;
  stamp: boolean;
};
export type Edit = Style & { crop: Crop };
export type Mix = { id: string; name: string; style: Style };

export const noAdjust = () => Object.fromEntries(ADJUST.map((a) => [a.id, 0])) as Record<AdjustId, number>;
export const defaultCrop = (): Crop => ({ ratio: 0, rot: 0, flip: false, zoom: 1, cx: 0.5, cy: 0.5 });
export const plainStyle = (): Style => ({
  filter: null, filterAmt: 100, lens: null, lensAmt: 100, adjust: noAdjust(),
  overlay: null, overlayAmt: 70, effect: null, effectAmt: 60, frame: "none", stamp: false,
});

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Size (in source fractions) and output pixels of the crop, after 90 degree turns. */
export function cropBox(c: Crop, sw: number, sh: number) {
  const [w, h] = c.rot % 2 ? [sh, sw] : [sw, sh];
  const r = c.ratio || w / h;
  const fw = Math.min(1, (r * h) / w) / c.zoom;
  const fh = Math.min(1, w / r / h) / c.zoom;
  return { fw, fh, cx: clamp(c.cx, fw / 2, 1 - fw / 2), cy: clamp(c.cy, fh / 2, 1 - fh / 2), w: Math.max(1, Math.round(w * fw)), h: Math.max(1, Math.round(h * fh)) };
}

/** Maps output uv (top-left origin) to source uv: [ax, bx, cx, ay, by, cy] so that s = ax*u + bx*v + cx. */
export function cropMatrix(c: Crop, sw: number, sh: number): number[] {
  const b = cropBox(c, sw, sh);
  const at = (u: number, v: number): [number, number] => {
    const x = b.cx + ((c.flip ? 1 - u : u) - 0.5) * b.fw;
    const y = b.cy + (v - 0.5) * b.fh;
    // undo a clockwise turn
    return c.rot === 0 ? [x, y] : c.rot === 1 ? [y, 1 - x] : c.rot === 2 ? [1 - x, 1 - y] : [1 - y, x];
  };
  const o = at(0, 0), i = at(1, 0), j = at(0, 1);
  return [i[0] - o[0], j[0] - o[0], o[0], i[1] - o[1], j[1] - o[1], o[1]];
}

/** Reads saved mixes defensively: storage can hold anything. */
export function parseMixes(raw: string | null): Mix[] {
  let data: unknown;
  try { data = JSON.parse(raw ?? "[]"); } catch { return []; }
  if (!Array.isArray(data)) return [];
  const num = (v: unknown, d: number, lo = 0, hi = 100) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, lo, hi) : d);
  const pick = <T extends string>(v: unknown, list: readonly { id: T }[]) => list.find((x) => x.id === v)?.id ?? null;
  return data.flatMap((m): Mix[] => {
    if (!m || typeof m !== "object" || typeof m.id !== "string" || typeof m.name !== "string" || !m.style || typeof m.style !== "object") return [];
    const s = m.style, d = plainStyle();
    return [{
      id: m.id,
      name: m.name.slice(0, 40),
      style: {
        filter: getLook(s.filter)?.kind === "filter" ? s.filter : null,
        filterAmt: num(s.filterAmt, d.filterAmt),
        lens: getLook(s.lens)?.kind === "lens" ? s.lens : null,
        lensAmt: num(s.lensAmt, d.lensAmt),
        adjust: Object.fromEntries(ADJUST.map((a) => [a.id, num(s.adjust?.[a.id], 0, a.min)])) as Style["adjust"],
        overlay: pick(s.overlay, OVERLAYS),
        overlayAmt: num(s.overlayAmt, d.overlayAmt),
        effect: pick(s.effect, EFFECTS),
        effectAmt: num(s.effectAmt, d.effectAmt),
        frame: pick(s.frame, FRAMES) ?? "none",
        stamp: s.stamp === true,
      },
    }];
  });
}

/** Camera-style date, for example "12 23 '26". */
export const stampText = (d: Date) => `${d.getMonth() + 1} ${String(d.getDate()).padStart(2, "0")} '${String(d.getFullYear()).slice(2)}`;
