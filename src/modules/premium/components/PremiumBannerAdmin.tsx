"use client";

/* eslint-disable @next/next/no-img-element -- previews of uploaded images. */
import { useEffect, useRef, useState } from "react";
import { ImageUp, Loader2, RotateCcw, Info } from "lucide-react";
import { BANNER_SPEC, type BannerTheme } from "../lib/banner";

type Banner = { id: string; imageUrl: string; createdAt: string } | null;

// Admin → Premium: the image behind "Learn · Research · Trade · Earn" on the
// members' dashboard, one for each theme. Uploading makes it live for every
// member within seconds; Reset goes back to the built-in art.
export function PremiumBannerAdmin() {
  const [current, setCurrent] = useState<{ light: Banner; dark: Banner }>({ light: null, dark: null });
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<BannerTheme | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [nonce, setNonce] = useState(0);
  const inputs = { light: useRef<HTMLInputElement>(null), dark: useRef<HTMLInputElement>(null) };

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/premium-banner", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => alive && setCurrent({ light: d.light ?? null, dark: d.dark ?? null }))
      .catch(() => {})
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [nonce]);

  const upload = async (theme: BannerTheme, file: File) => {
    setMsg(null);
    if (file.size > BANNER_SPEC.maxKB * 1024) {
      setMsg({ kind: "err", text: `That file is ${Math.round(file.size / 1024)} KB. Please keep it under ${BANNER_SPEC.maxKB} KB.` });
      return;
    }
    const dims = await new Promise<{ w: number; h: number } | null>((res) => {
      const img = new Image();
      img.onload = () => res({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => res(null);
      img.src = URL.createObjectURL(file);
    });
    setBusy(theme);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("theme", theme);
      const res = await fetch("/api/admin/premium-banner", { method: "POST", body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Upload failed.");
      const ratio = dims ? dims.w / dims.h : 4;
      const note = dims && (ratio < 3.4 || ratio > 4.6) ? ` Note: it is ${dims.w}×${dims.h} (${ratio.toFixed(1)}:1); ${BANNER_SPEC.width}×${BANNER_SPEC.height} (4:1) fits best.` : "";
      setMsg({ kind: "ok", text: `${theme === "light" ? "Light" : "Dark"} banner is live for members.${note}` });
      setNonce((n) => n + 1);
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setBusy(null);
    }
  };

  const reset = async (theme: BannerTheme) => {
    setBusy(theme);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/premium-banner?theme=${theme}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not reset.");
      setMsg({ kind: "ok", text: `${theme === "light" ? "Light" : "Dark"} banner is back to the built-in art.` });
      setNonce((n) => n + 1);
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Could not reset." });
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="mb-8 rounded-2xl border border-line bg-ink-900/60 p-5">
      <h2 className="font-display text-lg font-semibold text-zinc-100">Premium hero banner</h2>
      <p className="mt-1 text-sm text-zinc-500">The image behind “Learn · Research · Trade · Earn” on the members&apos; dashboard. One for each theme.</p>

      <div className="mt-3 flex gap-2.5 rounded-xl bg-gold-500/[0.07] p-3 text-[0.8125rem] leading-relaxed text-zinc-300 ring-1 ring-gold-500/20">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
        <div>
          <b className="text-gold-200">Size: {BANNER_SPEC.width} × {BANNER_SPEC.height} px ({BANNER_SPEC.ratio})</b>, {BANNER_SPEC.formats}, under {BANNER_SPEC.maxKB} KB.
          Keep the logo and main art in the <b>right {BANNER_SPEC.safeRightPct}%</b> (from x = {Math.round(BANNER_SPEC.width * (1 - BANNER_SPEC.safeRightPct / 100))} px). The left side sits under the
          headline and buttons, so keep it calm and plain. Make a light version (light background) and a dark version (dark background).
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {(["light", "dark"] as const).map((theme) => {
          const b = current[theme];
          return (
            <div key={theme} className="rounded-xl border border-line p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold capitalize text-zinc-200">{theme} theme</span>
                <span className="mono text-[0.6875rem] text-zinc-500">{b ? "Custom" : loaded ? "Built-in" : "…"}</span>
              </div>
              <div className={`relative aspect-[4/1] overflow-hidden rounded-lg ${theme === "light" ? "bg-[#fdfcf9]" : "bg-[#0a0a0b]"}`}>
                <img src={b?.imageUrl ?? `/premium/hero-${theme}.webp`} alt="" className={b ? "h-full w-full object-cover object-right" : "absolute right-0 top-0 h-full w-auto"} />
                <span className={`absolute left-[4%] top-1/2 -translate-y-1/2 text-[0.6875rem] font-bold ${theme === "light" ? "text-black/60" : "text-white/60"}`}>Headline area</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  ref={inputs[theme]}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void upload(theme, f);
                  }}
                />
                <button type="button" disabled={busy !== null} onClick={() => inputs[theme].current?.click()} className="btn-gold !px-4 !py-2 text-xs disabled:opacity-60">
                  {busy === theme ? <Loader2 className="mr-1.5 inline h-3.5 w-3.5 animate-spin" /> : <ImageUp className="mr-1.5 inline h-3.5 w-3.5" />}
                  Upload {theme}
                </button>
                {b && (
                  <button type="button" disabled={busy !== null} onClick={() => reset(theme)} className="btn-ghost !px-4 !py-2 text-xs disabled:opacity-60">
                    <RotateCcw className="mr-1.5 inline h-3.5 w-3.5" /> Reset to built-in
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {msg && <p className={`mt-3 text-sm ${msg.kind === "ok" ? "text-mint-300" : "text-red-300"}`} role="status">{msg.text}</p>}
    </section>
  );
}
