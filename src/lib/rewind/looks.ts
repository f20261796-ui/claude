export type FrameKind = "none" | "strip" | "sprocket" | "album" | "instant";

export type Look = {
  id: string;
  name: string;
  kind: "filter" | "lens";
  group: "Vintage" | "Retro 80s" | "Lens";
  /** glow radius (fraction of width), glow strength, soft focus 0..1 */
  glow?: [number, number, number];
  grain?: number;
  /** coarse coloured noise, like a cheap webcam */
  speckle?: number;
  vignette?: number;
  /** share of the lens colour to drop when a filter is on too (for tables that include a filter's look) */
  ease?: number;
  frame?: FrameKind;
  stamp?: boolean;
};

const filter = (id: string, name: string, group: "Vintage" | "Retro 80s", grain: number): Look => ({ id, name, kind: "filter", group, grain });
const lens = (id: string, name: string, o: Partial<Look> = {}): Look => ({ id, name, kind: "lens", group: "Lens", ...o });

/** Order matters: it is the order of the colour tables in public/rewind/looks.bin. */
export const LOOKS: Look[] = [
  filter("v1", "Vintage 1", "Vintage", 0.25),
  filter("v2", "Vintage 2", "Vintage", 0.2),
  filter("v3", "Vintage 3", "Vintage", 0.25),
  filter("v4", "Vintage 4", "Vintage", 0.25),
  filter("v5", "Vintage 5", "Vintage", 0.25),
  filter("v6", "Vintage 6", "Vintage", 0.2),
  filter("v7", "Vintage 7", "Vintage", 0.25),
  filter("r1", "Retro 1", "Retro 80s", 0),
  filter("r2", "Retro 2", "Retro 80s", 0),
  filter("r3", "Retro 3", "Retro 80s", 0),
  filter("r4", "Retro 4", "Retro 80s", 0),
  filter("r5", "Retro 5", "Retro 80s", 0),
  filter("r6", "Retro 6", "Retro 80s", 0),
  lens("dream", "Dreamcam", { glow: [0.03, 0.65, 0.7] }),
  lens("golden", "Golden", { vignette: 0.6, stamp: true }),
  lens("webcam", "Webcam", { glow: [0.03, 0, 0.35], speckle: 1 }),
  lens("silver", "Silver"),
  lens("nightfall", "Nightfall", { glow: [0.012, 0.2, 0], frame: "strip", grain: 0.12 }),
  lens("lilac", "Lilac"),
  lens("butter", "Butter"),
  lens("quiet", "Quiet"),
  lens("everyday", "Everyday"),
  lens("sunbleach", "Sunbleach"),
  lens("digicam", "Digicam"),
  lens("infrared", "Infrared", { ease: 0.4 }),
  lens("super8", "Super 8", { frame: "sprocket" }),
  lens("shade", "Shade"),
  lens("toybox", "Toybox", { ease: 0.4 }),
  lens("filmstrip", "Filmstrip", { frame: "strip" }),
  lens("studio", "Studio", { frame: "album" }),
  lens("album", "Album", { glow: [0.012, 0.2, 0], frame: "album" }),
];

export const FILTERS = LOOKS.filter((l) => l.kind === "filter");
export const LENSES = LOOKS.filter((l) => l.kind === "lens");
export const lookIndex = (id: string | null) => (id ? LOOKS.findIndex((l) => l.id === id) : -1);
export const getLook = (id: string | null) => LOOKS[lookIndex(id)] as Look | undefined;

/** Adjust sliders. `min` is 0 for one-directional controls and -100 for two-directional ones. */
export const ADJUST = [
  { id: "exposure", name: "Exposure", min: -100 },
  { id: "brightness", name: "Brightness", min: -100 },
  { id: "contrast", name: "Contrast", min: -100 },
  { id: "highlights", name: "Highlights", min: -100 },
  { id: "shadows", name: "Shadows", min: -100 },
  { id: "warmth", name: "Warmth", min: -100 },
  { id: "saturation", name: "Colour", min: -100 },
  { id: "fade", name: "Fade", min: 0 },
  { id: "glow", name: "Glow", min: 0 },
  { id: "soft", name: "Soft focus", min: 0 },
  { id: "grain", name: "Grain", min: 0 },
  { id: "vignette", name: "Vignette", min: 0 },
  { id: "fringe", name: "Colour fringe", min: 0 },
] as const;
export type AdjustId = (typeof ADJUST)[number]["id"];

export const OVERLAYS = [
  { id: "dust", name: "Dust" },
  { id: "scratches", name: "Scratches" },
  { id: "leakWarm", name: "Warm leak" },
  { id: "leakPink", name: "Pink leak" },
  { id: "leakSide", name: "Side burn" },
] as const;
export const EFFECTS = [
  { id: "paper", name: "Paper" },
  { id: "creased", name: "Creased" },
  { id: "plastic", name: "Plastic" },
  { id: "tape", name: "VHS lines" },
] as const;
export type OverlayId = (typeof OVERLAYS)[number]["id"];
export type EffectId = (typeof EFFECTS)[number]["id"];

export const RATIOS = [
  ["Original", 0], ["1:1", 1], ["4:5", 4 / 5], ["3:4", 3 / 4], ["9:16", 9 / 16], ["5:4", 5 / 4], ["4:3", 4 / 3], ["16:9", 16 / 9],
] as const;
export const FRAMES: { id: FrameKind; name: string }[] = [
  { id: "none", name: "None" }, { id: "strip", name: "Film strip" }, { id: "sprocket", name: "Sprockets" }, { id: "album", name: "Album" }, { id: "instant", name: "Instant" },
];
