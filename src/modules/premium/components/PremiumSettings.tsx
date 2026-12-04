"use client";

/* eslint-disable @next/next/no-img-element -- static app icon from /public. */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Sun, Moon, Check, LogOut, ShieldCheck, Loader2, Send } from "lucide-react";
import { useHydrated } from "@shared/hooks/useClientFlag";
import { usePremiumPrefs, setPremiumPrefs } from "../lib/prefs";
import { Icon3D } from "./Icon3D";
import { Avatar } from "./PremiumShell";
import { InstallPanel } from "./InstallApp";

type User = { name: string; username: string | null; email: string; image: string | null; membership: string };

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="pm-set-row">
      <div className="min-w-0">
        <div className="pm-set-label">{title}</div>
        {hint && <div className="pm-set-hint">{hint}</div>}
      </div>
      <div className="pm-set-control">{children}</div>
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`pm-switch${on ? " is-on" : ""}`} onClick={() => onChange(!on)}>
      <i />
    </button>
  );
}

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; label: string; icon?: React.ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="pm-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} className={value === o.v ? "is-on" : ""} onClick={() => onChange(o.v)}>
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Card({ id, icon, title, children }: { id: string; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="pm-card pm-set-card pm-enter">
      <h2 className="pm-set-title">{icon} {title}</h2>
      {children}
    </section>
  );
}

export function PremiumSettings({ user, supportUrl }: { user: User; supportUrl: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const prefs = usePremiumPrefs();
  const [, setFlip] = useState(0);
  const theme = hydrated && !document.documentElement.classList.contains("dark") ? "light" : "dark";
  const setTheme = (t: "light" | "dark") => {
    document.documentElement.classList.toggle("dark", t === "dark");
    try {
      localStorage.setItem("theme", t);
    } catch {
      /* storage blocked: applies for this visit */
    }
    setFlip((n) => n + 1);
  };

  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = name.trim();
    if (!v || v === user.name) return;
    setSaving("saving");
    setError("");
    try {
      const res = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: v }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Could not save your name.");
      setSaving("saved");
      router.refresh();
    } catch (err) {
      setSaving("error");
      setError(err instanceof Error ? err.message : "Could not save your name.");
    }
  };

  const [signingOutAll, setSigningOutAll] = useState<"idle" | "confirm" | "busy">("idle");
  const signOutEverywhere = async () => {
    if (signingOutAll === "idle") return setSigningOutAll("confirm");
    setSigningOutAll("busy");
    await fetch("/api/profile/sessions", { method: "DELETE" }).catch(() => null);
    await signOut({ callbackUrl: "/login" });
  };

  return (
    <div className="pm-settings">
      <nav className="pm-set-nav" aria-label="Settings sections">
        {[["profile", "Profile"], ["app", "Premium app"], ["appearance", "Appearance"], ["notifications", "Notifications"], ["membership", "Membership"], ["security", "Security"]].map(([id, label]) => (
          <a key={id} href={`#${id}`}>{label}</a>
        ))}
      </nav>

      <div className="pm-set-body">
        <Card id="profile" icon={<Icon3D kind="members" tone="blue" className="pm-set-icon" />} title="Profile">
          <div className="pm-set-profile">
            <Avatar name={user.name} image={user.image} className="pm-set-avatar" />
            <div className="min-w-0">
              <div className="pm-set-name">{user.name}</div>
              <div className="pm-set-hint">{user.username ? `@${user.username} · ` : ""}{user.email}</div>
            </div>
          </div>
          <form onSubmit={saveName} className="pm-set-form">
            <label htmlFor="pm-name" className="pm-set-label">Display name</label>
            <div className="pm-set-inline">
              <input
                id="pm-name"
                value={name}
                maxLength={60}
                onChange={(e) => {
                  setName(e.target.value);
                  setSaving("idle");
                }}
                className="pm-input"
                autoComplete="name"
              />
              <button type="submit" className="pm-btn pm-btn-primary pm-btn-sm" disabled={saving === "saving" || !name.trim() || name.trim() === user.name}>
                {saving === "saving" ? <Loader2 className="h-4 w-4 animate-spin" /> : saving === "saved" ? <Check className="h-4 w-4" /> : null}
                {saving === "saved" ? "Saved" : "Save"}
              </button>
            </div>
            {saving === "error" && <p className="pm-set-error" role="alert">{error}</p>}
          </form>
        </Card>

        <Card id="app" icon={<Icon3D kind="rocket" tone="gold" className="pm-set-icon" />} title="Premium app">
          <p className="pm-set-hint pm-install-lead">Install XYZ Premium on your phone or computer. It opens straight to Premium, on its own, without the rest of the website.</p>
          <div className="pm-install-row">
            <img src="/premium/app-192.png" alt="" className="pm-install-icon" />
            <InstallPanel />
          </div>
        </Card>

        <Card id="appearance" icon={<Icon3D kind="settings" tone="slate" className="pm-set-icon" />} title="Appearance">
          <Row title="Theme" hint="Light or dark. Saved on this device.">
            <Segmented
              label="Theme"
              value={theme}
              onChange={setTheme}
              options={[{ v: "light", label: "Light", icon: <Sun /> }, { v: "dark", label: "Dark", icon: <Moon /> }]}
            />
          </Row>
          <Row title="Animations" hint="Reduced turns off floating icons and entrance effects.">
            <Segmented
              label="Animations"
              value={prefs.motion}
              onChange={(v) => setPremiumPrefs({ motion: v })}
              options={[{ v: "full", label: "Full" }, { v: "reduced", label: "Reduced" }]}
            />
          </Row>
        </Card>

        <Card id="notifications" icon={<Icon3D kind="live" tone="fire" className="pm-set-icon" />} title="Notifications">
          <Row title="Live sessions" hint="Sessions starting within 48 hours, live now, and your reminders.">
            <Toggle label="Live session notifications" on={prefs.notifyLive} onChange={(v) => setPremiumPrefs({ notifyLive: v })} />
          </Row>
          <Row title="Learning streak" hint="A nudge on days you have not learned yet.">
            <Toggle label="Streak notifications" on={prefs.notifyStreak} onChange={(v) => setPremiumPrefs({ notifyStreak: v })} />
          </Row>
          <p className="pm-set-note">These show in the bell at the top of Premium and are saved on this device.</p>
        </Card>

        <Card id="membership" icon={<Icon3D kind="trophy" tone="gold" className="pm-set-icon" />} title="Membership">
          <Row title={user.membership === "Premium" ? "XYZ Premium" : "Super Admin access"} hint={user.membership === "Premium" ? "Your membership is active." : "You can open Premium to run it."}>
            <span className="pm-set-badge"><ShieldCheck /> Active</span>
          </Row>
          <Row title="Need help?" hint="Questions about your membership go to the team on Telegram.">
            <a href={supportUrl} target="_blank" rel="noopener noreferrer" className="pm-btn pm-btn-outline pm-btn-sm"><Send className="h-4 w-4" /> Message us</a>
          </Row>
        </Card>

        <Card id="security" icon={<Icon3D kind="labs" tone="purple" className="pm-set-icon" />} title="Security">
          <Row title="Sign out" hint="Sign out of this device.">
            <button type="button" className="pm-btn pm-btn-outline pm-btn-sm" onClick={() => signOut({ callbackUrl: "/" })}><LogOut className="h-4 w-4" /> Sign out</button>
          </Row>
          <Row title="Sign out of all devices" hint="Ends every login, on every device, within a minute.">
            <button type="button" className={`pm-btn pm-btn-sm ${signingOutAll === "confirm" ? "pm-btn-danger" : "pm-btn-outline"}`} disabled={signingOutAll === "busy"} onClick={signOutEverywhere}>
              {signingOutAll === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
              {signingOutAll === "confirm" ? "Yes, sign out everywhere" : "Sign out everywhere"}
            </button>
          </Row>
        </Card>
      </div>
    </div>
  );
}
