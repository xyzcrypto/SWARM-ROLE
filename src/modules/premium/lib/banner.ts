// The premium hero banner: sizes and rules shared by the admin uploader, the
// API and the dashboard. Client-safe.

/**
 * Recommended upload: 2400 x 600 px (4:1), JPG or WebP, under 700 KB.
 * The hero is about 4:1 on desktop; the image is drawn with object-fit: cover,
 * anchored to the right, so the right side is what always shows.
 *  - Keep the logo / main art in the RIGHT 45% (x 1320 to 2400).
 *  - Keep the LEFT 55% calm: the headline, text and buttons sit there, over a
 *    soft fade in the theme's background colour.
 *  - On phones the hero is taller and the image sits faded behind the text,
 *    so nothing essential should depend on the left side.
 */
export const BANNER_SPEC = {
  width: 2400,
  height: 600,
  ratio: "4:1",
  safeRightPct: 45,
  maxKB: 700,
  formats: "JPG, PNG or WebP",
} as const;

export const BANNER_THEMES = ["light", "dark"] as const;
export type BannerTheme = (typeof BANNER_THEMES)[number];
export const isBannerTheme = (v: unknown): v is BannerTheme => v === "light" || v === "dark";
export const BANNER_TAG = "premium-banner";
