"use client";

/* eslint-disable @next/next/no-img-element -- static logo from /public; next/image would add Vercel transfer for no gain (cost-check trap 3). */
import { useState } from "react";
import { Check, Crown, Loader2, Send, ShieldCheck, ShieldAlert, CalendarClock, Users, Sparkles, LineChart, Rocket, BadgeDollarSign } from "lucide-react";
import { BATCH_SIZE, EXPERIENCE, INTERESTS, PLANS, SOURCES, waitlistSchema } from "../lib/waitlist";
import { Icon3D } from "./Icon3D";

type Prefill = { name: string; email: string } | null;

/** The one Telegram account that contacts applicants. Shown on the page so no one pays an impersonator. */
export const CONTACT_HANDLE = "AneQueM";

const PERKS = [
  { icon: "research", tone: "blue", title: "Trading info & alpha", text: "The calls and research we have shared before, on names like Variational, Hyperliquid and Lighter." },
  { icon: "rocket", tone: "gold", title: "Early product access", text: "First access to what we are building next: portfolio management, derivatives and more." },
  { icon: "academy", tone: "teal", title: "Premium Academy", text: "Structured paths from basics to pro, with certificates." },
  { icon: "live", tone: "fire", title: "Live rooms & community", text: "Sessions, AMAs and a members-only community." },
] as const;

function SafetyNote({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`pm-w-safety${compact ? " is-compact" : ""}`} role="note">
      <ShieldAlert />
      <p>
        Only{" "}
        <a href={`https://t.me/${CONTACT_HANDLE}`} target="_blank" rel="noopener noreferrer">@{CONTACT_HANDLE}</a>{" "}
        will contact you about Premium, personally. Please verify the username exactly before you reply, and never pay anyone else who
        messages you about Premium.
      </p>
    </div>
  );
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="pm-w-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="pm-w-err" role="alert">{error}</p> : hint ? <p className="pm-w-hint">{hint}</p> : null}
    </div>
  );
}

export function WaitlistForm({ prefill, already, open, daysLeft }: { prefill: Prefill; already: boolean; open: boolean; daysLeft: number }) {
  const [name, setName] = useState(prefill?.name ?? "");
  const [email, setEmail] = useState(prefill?.email ?? "");
  const [telegram, setTelegram] = useState("");
  const [country, setCountry] = useState("");
  const [experience, setExperience] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [source, setSource] = useState("");
  const [about, setAbout] = useState("");
  const [plan, setPlan] = useState("");
  const [reason, setReason] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">(already ? "done" : "idle");
  const [serverError, setServerError] = useState("");

  const toggle = (v: string) => setInterests((xs) => (xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = { name, email, telegram, country, experience, interests, source, about, plan, reason, website };
    const parsed = waitlistSchema.safeParse(body);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const i of parsed.error.issues) {
        const k = String(i.path[0] ?? "form");
        if (!next[k]) next[k] = i.message;
      }
      setErrors(next);
      document.getElementById(`pm-w-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    setErrors({});
    setState("sending");
    setServerError("");
    try {
      const res = await fetch("/api/premium/waitlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Could not send. Please try again.");
      setState("done");
    } catch (err) {
      setState("error");
      setServerError(err instanceof Error ? err.message : "Could not send. Please try again.");
    }
  };

  return (
    <div className="pm-root pm-page pm-wait">
      <div className="pm-wait-scroll">
        <div className="pm-wait-inner">
          <header className="pm-wait-hero pm-enter">
            <div className="pm-wait-brand">
              <img src="/logo.png" alt="XYZ Crypto" />
              <span>XYZ Crypto <b>PREMIUM <Crown fill="currentColor" strokeWidth={1.4} /></b></span>
            </div>

            <div className={`pm-w-deadline${open ? "" : " is-closed"}`}>
              <CalendarClock />
              {open ? (
                <span>
                  Applications close <b>31 December</b>. Onboarding starts right after. <em>{daysLeft} {daysLeft === 1 ? "day" : "days"} left</em>
                </span>
              ) : (
                <span>Applications for this batch closed on <b>31 December</b>. Onboarding has started.</span>
              )}
            </div>

            <h1>Join the <span className="pm-gold-text">Premium</span> waitlist</h1>
            <p>
              2027 is a very important year for us, and Premium is where we build it with the people who are serious about it. Apply below and
              the team will review you personally.
            </p>

            <div className="pm-w-exclusive">
              <Users />
              <div>
                <b>Premium is not for everyone.</b>
                <span>We want quality people, so this batch takes only {BATCH_SIZE} members. Every application is reviewed and discussed with you first.</span>
              </div>
            </div>

            <h2 className="pm-w-section-title"><Sparkles /> What you get</h2>
            <ul className="pm-wait-perks">
              {PERKS.map((p, i) => (
                <li key={p.title} className="pm-enter" style={{ "--i": i + 1 } as React.CSSProperties}>
                  <Icon3D kind={p.icon} tone={p.tone} anim="float" className="pm-wait-perk-icon" />
                  <span><b>{p.title}</b><small>{p.text}</small></span>
                </li>
              ))}
            </ul>

            <h2 className="pm-w-section-title"><BadgeDollarSign /> Pricing</h2>
            <div className="pm-w-plans">
              {PLANS.map((p) => (
                <div key={p.v} className={`pm-w-plan${p.v === "year" ? " is-featured" : ""}`}>
                  {p.v === "year" && <span className="pm-w-plan-tag">Best value</span>}
                  <span className="pm-w-plan-label">{p.label}</span>
                  <b className="pm-w-plan-price">{p.price}</b>
                  <small>{p.note}</small>
                </div>
              ))}
            </div>
            <p className="pm-w-why-price">
              <LineChart />
              <span>
                We charge for our time, our value and your seriousness. Every dollar goes into developing the website and building our upcoming
                products. <Rocket className="pm-w-inline" /> You pay only after the team has discussed your application with you.
              </span>
            </p>

            <SafetyNote />
          </header>

          <section className="pm-card pm-wait-card pm-enter" style={{ "--i": 2 } as React.CSSProperties} aria-live="polite">
            {!open && state !== "done" ? (
              <div className="pm-wait-done">
                <Icon3D kind="calendar" tone="gold" className="pm-wait-done-icon" />
                <h2>Applications are closed</h2>
                <p>This batch closed on 31 December and onboarding has started. Follow XYZ Crypto for the next batch.</p>
                <SafetyNote compact />
              </div>
            ) : state === "done" ? (
              <div className="pm-wait-done">
                <Icon3D kind="cert" tone="gold" anim="float" className="pm-wait-done-icon" />
                <h2>You are on the list</h2>
                <p>Thanks{name ? `, ${name.split(/\s+/)[0]}` : ""}. We review every application and will message you on Telegram after 31 December, when onboarding starts.</p>
                <SafetyNote compact />
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <h2>Your details</h2>
                <div className="pm-w-grid">
                  <Field id="pm-w-name" label="Full name" error={errors.name}>
                    <input id="pm-w-name" className="pm-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} required />
                  </Field>
                  <Field id="pm-w-email" label="Email" error={errors.email}>
                    <input id="pm-w-email" className="pm-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={120} required />
                  </Field>
                  <Field id="pm-w-telegram" label="Telegram username" hint="We contact you here, for example @yourname." error={errors.telegram}>
                    <input id="pm-w-telegram" className="pm-input" value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="@username" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={60} required />
                  </Field>
                  <Field id="pm-w-country" label="Country (optional)" error={errors.country}>
                    <input id="pm-w-country" className="pm-input" value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country-name" maxLength={60} />
                  </Field>
                </div>

                <fieldset className="pm-w-fieldset">
                  <legend>Your crypto experience</legend>
                  <div className="pm-w-options" id="pm-w-experience" tabIndex={-1}>
                    {EXPERIENCE.map((x) => (
                      <label key={x.v} className={`pm-w-option${experience === x.v ? " is-on" : ""}`}>
                        <input type="radio" name="experience" value={x.v} checked={experience === x.v} onChange={() => setExperience(x.v)} />
                        <b>{x.label}</b>
                        <small>{x.hint}</small>
                      </label>
                    ))}
                  </div>
                  {errors.experience && <p className="pm-w-err" role="alert">{errors.experience}</p>}
                </fieldset>

                <fieldset className="pm-w-fieldset">
                  <legend>What do you want from Premium?</legend>
                  <div className="pm-w-chips" id="pm-w-interests" tabIndex={-1}>
                    {INTERESTS.map((x) => (
                      <label key={x.v} className={`pm-w-chip${interests.includes(x.v) ? " is-on" : ""}`}>
                        <input type="checkbox" checked={interests.includes(x.v)} onChange={() => toggle(x.v)} />
                        {interests.includes(x.v) && <Check strokeWidth={3} />}
                        {x.label}
                      </label>
                    ))}
                  </div>
                  {errors.interests && <p className="pm-w-err" role="alert">{errors.interests}</p>}
                </fieldset>

                <Field
                  id="pm-w-about"
                  label="Tell us about yourself"
                  hint="Your experience, skills, what you trade or build, and anything else we should know. We discuss this with you before adding you to Premium."
                  error={errors.about}
                >
                  <textarea
                    id="pm-w-about"
                    className="pm-input pm-w-textarea pm-w-about"
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                    maxLength={1500}
                    rows={5}
                    placeholder="For example: trading for 2 years, mostly perps on Hyperliquid. I also do on-chain research and farm airdrops..."
                    required
                  />
                  <span className="pm-w-count">{about.trim().length}/1500</span>
                </Field>

                <fieldset className="pm-w-fieldset">
                  <legend>Which plan are you interested in?</legend>
                  <div className="pm-w-options pm-w-plan-pick" id="pm-w-plan" tabIndex={-1}>
                    {PLANS.map((p) => (
                      <label key={p.v} className={`pm-w-option${plan === p.v ? " is-on" : ""}`}>
                        <input type="radio" name="plan" value={p.v} checked={plan === p.v} onChange={() => setPlan(p.v)} />
                        <b>{p.label} <span className="pm-gold-text">{p.price}</span></b>
                        <small>{p.note}</small>
                      </label>
                    ))}
                  </div>
                  {errors.plan && <p className="pm-w-err" role="alert">{errors.plan}</p>}
                </fieldset>

                <div className="pm-w-grid">
                  <Field id="pm-w-source" label="Where did you hear about us? (optional)">
                    <select id="pm-w-source" className="pm-input" value={source} onChange={(e) => setSource(e.target.value)}>
                      <option value="">Choose one</option>
                      {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                </div>
                <Field id="pm-w-reason" label="Why do you want to join Premium? (optional)" error={errors.reason}>
                  <textarea id="pm-w-reason" className="pm-input pm-w-textarea" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} />
                </Field>

                <div className="pm-w-hp" aria-hidden="true">
                  <label htmlFor="pm-w-website">Website</label>
                  <input id="pm-w-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                </div>

                <SafetyNote compact />
                {state === "error" && <p className="pm-w-err pm-w-server" role="alert">{serverError}</p>}
                <button type="submit" className="pm-btn pm-btn-primary pm-w-submit" disabled={state === "sending"}>
                  {state === "sending" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                  {state === "sending" ? "Sending…" : "Apply for Premium"}
                </button>
                <p className="pm-w-privacy"><ShieldCheck /> Your details are only seen by the XYZ Crypto team and used to contact you about Premium.</p>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
