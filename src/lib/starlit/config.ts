/** Starlit — public config (safe for the browser). */
export const loveConfig = {
  brand: "Starlit",
  price: Number(process.env.NEXT_PUBLIC_LOVE_PRICE_INR ?? 99),
  siteUrl: (process.env.NEXT_PUBLIC_LOVE_SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  instagram: process.env.NEXT_PUBLIC_LOVE_INSTAGRAM_URL ?? "https://instagram.com",
};

/** True when this deployment is the Starlit site (its own Vercel project). Then "/" is the Starlit landing. */
export const isStarlit = process.env.NEXT_PUBLIC_BRAND === "starlit";

/** Brand-aware path: on the Starlit site routes live at the root, elsewhere under /love. */
export const L = (path: string) => (isStarlit ? path : `/love${path === "/" ? "" : path}`);

export const giftUrl = (slug: string) => `${loveConfig.siteUrl}/for/${slug}`;
