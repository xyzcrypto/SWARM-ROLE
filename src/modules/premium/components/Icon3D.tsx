import { useId } from "react";
import type { IconKind, Tone } from "../lib/sections";

// Code-built 3D icons for the premium area. Each glyph is drawn in four layers:
//   1. an extrusion: the shape again, nudged down, in the tone's deepest shade,
//      which reads as thickness;
//   2. the body, with a top-lit gradient;
//   3. a gloss: white fading out by mid-height, the light catching the top;
//   4. details (facets, ribbons, highlights) in white.
// Vector, so it is sharp on any screen, and a few hundred bytes per glyph.
// Colour comes from the tone class (premium.css, .i3-<tone>), animation from
// the `anim` class: both are CSS, so nothing here depends on JS to be visible.

type Layer = { d: string; stroke?: number };
type Glyph = { body: Layer[]; detail?: Layer[] };

const G: Record<IconKind, Glyph> = {
  home: {
    body: [{ d: "M12 2.8 2.2 11.2c-.6.5-.2 1.4.6 1.4H5v7.6c0 .6.4 1 1 1h4v-5.8h4v5.8h4c.6 0 1-.4 1-1v-7.6h2.2c.8 0 1.2-.9.6-1.4z" }],
  },
  academy: {
    body: [
      { d: "M12 3.2 1.2 8.4 12 13.6l10.8-5.2z" },
      { d: "M5.6 11v4.6c0 2 2.9 3.9 6.4 3.9s6.4-1.9 6.4-3.9V11L12 14.1z" },
    ],
    detail: [{ d: "M20.4 9.4v5.4", stroke: 1.4 }, { d: "M20.4 16.4a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2z" }],
  },
  community: {
    body: [
      { d: "M9 11.2a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6zM2 20.4c0-3.9 3.1-7 7-7s7 3.1 7 7c0 .4-.3.8-.8.8H2.8c-.5 0-.8-.4-.8-.8z" },
      { d: "M16.8 10.6a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2zM17.2 13.2c2.8.2 4.8 2.6 4.8 5.6v.6c0 .5-.4.9-.9.9h-3.8c0-2.8-1-5-2.6-6.6.8-.4 1.6-.5 2.5-.5z" },
    ],
  },
  members: {
    body: [
      { d: "M12 11.4a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.6 20.4c0-4 3.3-7.2 7.4-7.2s7.4 3.2 7.4 7.2c0 .5-.4.8-.8.8H5.4c-.4 0-.8-.3-.8-.8z" },
    ],
    detail: [{ d: "m18.4 3.2.7 1.4 1.5.2-1.1 1.1.3 1.5-1.4-.7-1.4.7.3-1.5-1.1-1.1 1.5-.2z" }],
  },
  live: {
    body: [{ d: "M12 14.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z" }, { d: "M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5 5a9.9 9.9 0 0 0 0 14M19 5a9.9 9.9 0 0 1 0 14", stroke: 2.3 }],
  },
  research: {
    body: [{ d: "M3.5 14.5h3.6v6H3.5zM8.6 11h3.6v9.5H8.6zM13.7 8.2h3.6v12.3h-3.6zM18.8 5h3.6v15.5h-3.6z" }],
    detail: [{ d: "m2.6 10.5 5.2-3.8 4.1 1.7 6.8-6", stroke: 1.6 }],
  },
  paths: {
    body: [{ d: "M3 15h3.6v6H3zM8.3 12h3.6v9H8.3zM13.6 9.5h3.6V21h-3.6zM18.9 7h3.6v14h-3.6z" }],
    detail: [{ d: "m3 11 5-3.6 4 1.6 6.6-6M15.2 3h3.4v3.4", stroke: 1.7 }],
  },
  airdrops: {
    body: [{ d: "M6.4 3.2h11.2l4.6 5.9L12 21.2 1.8 9.1z" }],
    detail: [{ d: "M1.8 9.1h20.4M9 3.2 7.5 9.1 12 21.2l4.5-12.1L15 3.2", stroke: 1.1 }],
  },
  rewards: {
    body: [{ d: "M3.8 10.6h16.4v9.4c0 .8-.6 1.4-1.4 1.4H5.2c-.8 0-1.4-.6-1.4-1.4z" }, { d: "M2.6 7.2c0-.6.4-1 1-1h16.8c.6 0 1 .4 1 1v3.2H2.6z" }],
    detail: [{ d: "M12 6.2v15.2", stroke: 2 }, { d: "M12 6.2C10.6 3.2 7.3 2.8 7 4.6 6.7 6.2 9.6 6.4 12 6.2zm0 0c1.4-3 4.7-3.4 5-1.6.3 1.6-2.6 1.8-5 1.6z", stroke: 1.3 }],
  },
  labs: {
    body: [{ d: "M9.2 2.6h5.6v1.8h-.8v4.4l5.6 9.6c.9 1.6-.2 3.6-2 3.6H6.4c-1.8 0-2.9-2-2-3.6L10 8.8V4.4h-.8z" }],
    detail: [{ d: "M6.6 15.4h10.8", stroke: 1.2 }, { d: "M9.2 18.2a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8zM13.6 19.4a.7.7 0 1 0 0-1.4.7.7 0 0 0 0 1.4z" }],
  },
  feedback: {
    body: [{ d: "M4.2 3.8h15.6c1 0 1.8.8 1.8 1.8v10c0 1-.8 1.8-1.8 1.8H9.4l-4.8 3.8c-.4.3-1 0-1-.5v-3.3h.6c-1 0-1.8-.8-1.8-1.8v-10c0-1 .8-1.8 1.8-1.8z" }],
    detail: [{ d: "M7 8.6h10M7 12.2h6.4", stroke: 1.6 }],
  },
  competition: {
    body: [
      { d: "M6.6 2.8h10.8v5.6a5.4 5.4 0 0 1-10.8 0zM10.7 13.4h2.6v3.6h-2.6zM8.2 17.6h7.6c.7 0 1.2.5 1.2 1.2v1.8H7v-1.8c0-.7.5-1.2 1.2-1.2z" },
      { d: "M7 5.2H4.6c0 3 1.2 4.5 3.2 4.9M17 5.2h2.4c0 3-1.2 4.5-3.2 4.9", stroke: 1.8 },
    ],
    detail: [{ d: "M10.4 5.2h3.2M12 5.2v4.4M10.6 9.6h2.8", stroke: 1.3 }],
  },
  market: {
    body: [{ d: "M5 6h2v12H5zM10.5 3h2v14h-2zM16 8h2v9h-2z" }, { d: "M3.6 8h4.8v8H3.6zM9.1 6h4.8v8H9.1zM14.6 10h4.8v5h-4.8z" }],
    detail: [{ d: "M3 21h18", stroke: 1.4 }],
  },
  journal: {
    body: [{ d: "M6 2.6h11.6c1 0 1.8.8 1.8 1.8v15.2c0 1-.8 1.8-1.8 1.8H6c-1 0-1.8-.8-1.8-1.8V4.4c0-1 .8-1.8 1.8-1.8z" }],
    detail: [{ d: "M8 7.4h8M8 11h8M8 14.6h5", stroke: 1.5 }, { d: "M4.2 6.4h2.2M4.2 12h2.2M4.2 17.6h2.2", stroke: 1.4 }],
  },
  flame: {
    body: [{ d: "M12.4 1.6c.6 3.3 4 5.1 5.1 8.6 1.3 3.9-.7 9.5-5.4 10.3-4.9.8-8.1-2.8-8.1-6.8 0-3 1.7-4.9 2.9-6.3.2 1.7 1 2.9 2.2 3.4-.4-3.5.7-6.8 3.3-9.2z" }],
    detail: [{ d: "M12.5 10.8c2.1 2 3 4 2.4 6.1-.5 1.7-2 2.6-3.3 2.6-1.8 0-3.2-1.3-3.2-3.1 0-1.6 1.1-2.6 1.9-3.3.1 1 .6 1.6 1.2 1.9-.2-1.5.2-3.1 1-4.2z" }],
  },
  trophy: {
    body: [
      { d: "M6.6 2.8h10.8v5.6a5.4 5.4 0 0 1-10.8 0zM10.7 13.4h2.6v3.6h-2.6zM8.2 17.6h7.6c.7 0 1.2.5 1.2 1.2v1.8H7v-1.8c0-.7.5-1.2 1.2-1.2z" },
      { d: "M7 5.2H4.6c0 3 1.2 4.5 3.2 4.9M17 5.2h2.4c0 3-1.2 4.5-3.2 4.9", stroke: 1.8 },
    ],
    detail: [{ d: "m12 4.6.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" }],
  },
  cert: {
    body: [
      { d: "m8.2 14.4-2.6 7 2.7-.9 1.6 2.3 2.1-6.3zM15.8 14.4l2.6 7-2.7-.9-1.6 2.3-2.1-6.3z" },
      { d: "M12 1.6l1.9 1.4 2.3-.3 1 2.1 2.1 1-.3 2.3 1.4 1.9-1.4 1.9.3 2.3-2.1 1-1 2.1-2.3-.3L12 17.6l-1.9-1.4-2.3.3-1-2.1-2.1-1 .3-2.3-1.4-1.9 1.4-1.9-.3-2.3 2.1-1 1-2.1 2.3.3z" },
    ],
    detail: [{ d: "M12 14.4a4.8 4.8 0 1 0 0-9.6 4.8 4.8 0 0 0 0 9.6z", stroke: 1.1 }, { d: "m12 6.4 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" }],
  },
  layers: {
    body: [{ d: "m12 2.6 9.6 4.9L12 12.4 2.4 7.5z" }, { d: "m4.6 10.7-2.2 1.2 9.6 4.9 9.6-4.9-2.2-1.2L12 14.5z" }, { d: "m4.6 15.1-2.2 1.2 9.6 4.9 9.6-4.9-2.2-1.2L12 18.9z" }],
  },
  book: {
    body: [{ d: "M11.2 6.1C9.6 4.6 7.2 3.9 2.6 4v14.4c4.6-.1 7 .6 8.6 2.1zM12.8 6.1c1.6-1.5 4-2.2 8.6-2.1v14.4c-4.6-.1-7 .6-8.6 2.1z" }],
  },
  bolt: {
    body: [{ d: "M13.6 1.8 4.4 13.6h6.3l-1.4 8.6 9.3-12.1h-6.4z" }],
  },
  calendar: {
    body: [{ d: "M5.4 4.4h13.2c1.5 0 2.6 1.2 2.6 2.6v11.6c0 1.5-1.2 2.6-2.6 2.6H5.4c-1.5 0-2.6-1.2-2.6-2.6V7c0-1.4 1.2-2.6 2.6-2.6z" }],
    detail: [{ d: "M2.8 9.4h18.4", stroke: 1.4 }, { d: "M8 2.6v3.6M16 2.6v3.6", stroke: 1.8 }, { d: "M7 12.6h2.4V15H7zM10.8 12.6h2.4V15h-2.4zM14.6 12.6H17V15h-2.4z" }],
  },
  rocket: {
    body: [{ d: "M20.6 3.4c-4.6-.4-8.6 1.6-11.4 5.6L6.4 9l-3 3.2 3.8.6 4 4 .6 3.8L15 17.6l-.1-2.8c4-2.8 6-6.8 5.7-11.4z" }, { d: "M6.2 15.3c-1.7.4-2.7 1.9-3 5.5 3.6-.3 5.1-1.3 5.5-3z" }],
    detail: [{ d: "M15.2 10.7a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8z" }],
  },
  grid: {
    body: [{ d: "M3 5c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v4c0 1.1-.9 2-2 2H5c-1.1 0-2-.9-2-2zM13 5c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v4c0 1.1-.9 2-2 2h-4c-1.1 0-2-.9-2-2zM3 15c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v4c0 1.1-.9 2-2 2H5c-1.1 0-2-.9-2-2zM13 15c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v4c0 1.1-.9 2-2 2h-4c-1.1 0-2-.9-2-2z" }],
  },
  settings: {
    body: [{ d: "M10.4 2h3.2l.5 2.6 1.8.8 2.2-1.5 2.3 2.3-1.5 2.2.8 1.8 2.6.5v3.2l-2.6.5-.8 1.8 1.5 2.2-2.3 2.3-2.2-1.5-1.8.8-.5 2.6h-3.2l-.5-2.6-1.8-.8-2.2 1.5-2.3-2.3 1.5-2.2-.8-1.8L2 13.6v-3.2l2.6-.5.8-1.8-1.5-2.2 2.3-2.3 2.2 1.5 1.8-.8zM12 15.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8z" }],
  },
};

export type IconAnim = "float" | "flicker" | "pulse" | "none";

export function Icon3D({ kind, tone, className = "", anim = "none", label }: { kind: IconKind; tone: Tone; className?: string; anim?: IconAnim; label?: string }) {
  const u = useId().replace(/:/g, "");
  const g = G[kind];
  const paint = (l: Layer, fill: string, key: string, dy = 0) =>
    l.stroke ? (
      <path key={key} d={l.d} fill="none" stroke={fill} strokeWidth={l.stroke} strokeLinecap="round" strokeLinejoin="round" transform={dy ? `translate(0 ${dy})` : undefined} />
    ) : (
      <path key={key} d={l.d} fill={fill} fillRule="evenodd" transform={dy ? `translate(0 ${dy})` : undefined} />
    );
  return (
    <svg
      viewBox="0 0 24 24"
      className={`i3 i3-${tone} i3-${kind}${anim !== "none" ? ` i3-${anim}` : ""} ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <linearGradient id={`${u}b`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" style={{ stopColor: "var(--i3-a)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--i3-b)" }} />
          <stop offset="1" style={{ stopColor: "var(--i3-c)" }} />
        </linearGradient>
        <linearGradient id={`${u}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="i3-depth">{g.body.map((l, i) => paint(l, "var(--i3-d)", `d${i}`, 1.1))}</g>
      <g className="i3-body">{g.body.map((l, i) => paint(l, `url(#${u}b)`, `b${i}`))}</g>
      <g className="i3-gloss">{g.body.map((l, i) => paint(l, `url(#${u}g)`, `g${i}`))}</g>
      {g.detail && <g className="i3-detail">{g.detail.map((l, i) => paint(l, "var(--i3-x)", `x${i}`))}</g>}
      {anim === "pulse" && <circle className="i3-ring" cx="12" cy="12" r="4" fill="none" stroke="var(--i3-b)" strokeWidth="1.2" />}
    </svg>
  );
}
