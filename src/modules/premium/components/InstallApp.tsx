"use client";

import { useState } from "react";
import { Download, Share, SquarePlus, CheckCircle2 } from "lucide-react";
import { useInstall } from "../lib/install";

/** Account-menu item: only when this browser can install directly. */
export function InstallMenuItem({ onDone }: { onDone: () => void }) {
  const { mode, install } = useInstall();
  if (mode !== "prompt") return null;
  return (
    <button
      type="button"
      role="menuitem"
      onClick={async () => {
        await install();
        onDone();
      }}
    >
      <Download /> Install Premium app
    </button>
  );
}

/** Settings section: the right instructions for this device. */
export function InstallPanel() {
  const { mode, install } = useInstall();
  const [busy, setBusy] = useState(false);

  if (mode === "installed") {
    return (
      <p className="pm-install-ok"><CheckCircle2 /> You are using the XYZ Premium app.</p>
    );
  }
  if (mode === "prompt") {
    return (
      <button
        type="button"
        className="pm-btn pm-btn-primary pm-btn-sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await install();
          setBusy(false);
        }}
      >
        <Download className="h-4 w-4" /> Install XYZ Premium
      </button>
    );
  }
  if (mode === "ios") {
    return (
      <ol className="pm-install-steps">
        <li>Open this page in <b>Safari</b>.</li>
        <li>Tap <Share className="pm-inline-icon" /> <b>Share</b> at the bottom of the screen.</li>
        <li>Choose <SquarePlus className="pm-inline-icon" /> <b>Add to Home Screen</b>, then <b>Add</b>.</li>
      </ol>
    );
  }
  return (
    <p className="pm-set-hint">
      Open Premium in Chrome or Edge (Android, Windows, Mac) and use <b>Install app</b> from the browser menu. On iPhone, use Safari and
      Share, then Add to Home Screen.
    </p>
  );
}
