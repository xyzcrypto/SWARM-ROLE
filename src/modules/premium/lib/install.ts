"use client";

import { useSyncExternalStore } from "react";

// "Install the Premium app": the members-only part of the site as its own app
// on a phone or desktop (manifest: public/premium/manifest.webmanifest, scoped
// to /premium, so the installed app opens Premium only, never the full site).
//
// Chrome, Edge and Android fire `beforeinstallprompt` once, possibly before any
// component mounts, so it is captured at module load. iPhone and iPad have no
// prompt at all: Safari's Share > Add to Home Screen is the only way, so the UI
// shows those steps instead.

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let deferred: PromptEvent | null = null;
let installedNow = false;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    if (!window.location.pathname.startsWith("/premium")) return;
    e.preventDefault();
    deferred = e as PromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installedNow = true;
    notify();
  });
}

export type InstallState = { mode: "prompt" | "ios" | "installed" | "unsupported" };

let snap: InstallState = { mode: "unsupported" };
function read(): InstallState {
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const mode: InstallState["mode"] = standalone || installedNow ? "installed" : deferred ? "prompt" : ios ? "ios" : "unsupported";
  if (mode !== snap.mode) snap = { mode };
  return snap;
}
const SERVER: InstallState = { mode: "unsupported" };

function subscribe(cb: () => void) {
  subs.add(cb);
  return () => subs.delete(cb);
}

/** Server and hydration render "unsupported" (nothing shown); the real state follows. */
export function useInstall(): InstallState & { install: () => Promise<boolean> } {
  const state = useSyncExternalStore(subscribe, read, () => SERVER);
  const install = async () => {
    if (!deferred) return false;
    const e = deferred;
    deferred = null;
    await e.prompt();
    const { outcome } = await e.userChoice;
    notify();
    return outcome === "accepted";
  };
  return { ...state, install };
}
