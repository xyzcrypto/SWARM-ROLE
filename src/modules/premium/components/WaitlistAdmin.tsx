"use client";

import { Fragment, useEffect, useState } from "react";
import { Send, Download, Loader2, RefreshCw } from "lucide-react";
import { formatDateTime, maskEmail } from "@/lib/utils";
import { EXPERIENCE, INTERESTS, PLANS, WAITLIST_STATUSES, type WaitlistStatus } from "../lib/waitlist";

// Admin dashboard → Waitlist: everyone who asked to join Premium through the
// form at /premium. Staff review, message them on Telegram, and mark progress.
// (Making someone Premium stays in Members → Make Premium, as before.)

type Row = {
  id: string;
  email: string;
  name: string;
  telegram: string;
  country: string | null;
  experience: string;
  interests: string[];
  source: string | null;
  about: string;
  plan: string | null;
  reason: string | null;
  status: WaitlistStatus;
  note: string | null;
  createdAt: string;
};

const STATUS_STYLE: Record<WaitlistStatus, string> = {
  new: "bg-sky-500/12 text-sky-300 ring-sky-500/30",
  contacted: "bg-gold-500/12 text-gold-200 ring-gold-500/30",
  approved: "bg-mint-500/12 text-mint-300 ring-mint-500/30",
  declined: "bg-white/5 text-zinc-400 ring-white/10",
};
const label = (list: readonly { v: string; label: string }[], v: string) => list.find((x) => x.v === v)?.label ?? v;

export function WaitlistAdmin() {
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<WaitlistStatus | "all">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<string | null>(null);

  // `nonce` re-runs the fetch for Refresh. State is only set from the promise
  // callbacks, never synchronously inside the effect.
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    let alive = true;
    fetch(`/api/admin/premium-waitlist${filter === "all" ? "" : `?status=${filter}`}`, { cache: "no-store" })
      .then(async (res) => {
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d.error || "Could not load the waitlist.");
        if (!alive) return;
        setRows(d.rows ?? []);
        setCounts(d.counts ?? {});
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : "Could not load the waitlist."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [filter, nonce]);
  const reload = () => {
    setLoading(true);
    setError("");
    setNonce((n) => n + 1);
  };
  const pick = (s: WaitlistStatus | "all") => {
    if (s === filter) return;
    setLoading(true);
    setError("");
    setFilter(s);
  };

  const setStatus = async (row: Row, status: WaitlistStatus) => {
    setBusy(row.id);
    setError("");
    try {
      const res = await fetch("/api/admin/premium-waitlist", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id, status }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Could not update.");
      setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, status } : r)));
      setCounts((c) => ({ ...c, [row.status]: Math.max(0, (c[row.status] ?? 1) - 1), [status]: (c[status] ?? 0) + 1 }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update.");
    } finally {
      setBusy(null);
    }
  };

  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-zinc-100">Premium waitlist</h2>
          <p className="text-sm text-zinc-500">People who asked to join Premium from the link. Message them on Telegram, then mark their status.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={reload} className="btn-ghost !px-3 !py-2 text-xs" aria-label="Refresh"><RefreshCw className="h-3.5 w-3.5" /></button>
          <a href="/api/admin/premium-waitlist?format=csv" className="btn-ghost !px-4 !py-2 text-xs"><Download className="mr-1.5 inline h-3.5 w-3.5" />Export CSV</a>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", ...WAITLIST_STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => pick(s)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize ring-1 transition-colors ${filter === s ? "bg-gold-500/15 text-gold-200 ring-gold-500/40" : "bg-white/5 text-zinc-400 ring-white/10 hover:text-zinc-200"}`}
          >
            {s} <span className="mono ml-1 text-zinc-500">{s === "all" ? total : counts[s] ?? 0}</span>
          </button>
        ))}
      </div>

      {error && <p className="mb-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300 ring-1 ring-red-500/20">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[21.25rem] text-left text-sm md:min-w-[46rem]">
          <thead className="bg-ink-700/60 mono text-[0.6875rem] uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-4 py-3 font-medium">Person</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Experience · Plan</th>
              <th className="hidden px-4 py-3 font-medium lg:table-cell">Submitted</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Contact</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading && rows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-zinc-500"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
            )}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-zinc-500">No one {filter === "all" ? "yet" : `marked ${filter}`}. Share xyzcrypto.io/premium to start the list.</td></tr>
            )}
            {rows.map((r) => (
              <Fragment key={r.id}>
                <tr className="cursor-pointer hover:bg-white/[0.02]" onClick={() => setOpen((o) => (o === r.id ? null : r.id))}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-zinc-200">{r.name}</div>
                    <div className="mono text-[0.6875rem] text-zinc-500">
                      @{r.telegram} ·{" "}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRevealed((x) => (x === r.id ? null : r.id));
                        }}
                        className="hover:text-gold-200"
                        title="Reveal email"
                      >
                        {revealed === r.id ? r.email : maskEmail(r.email)}
                      </button>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 text-zinc-400 md:table-cell">{label(EXPERIENCE, r.experience)}<div className="text-[0.6875rem] text-gold-300/80">{r.plan ? label(PLANS, r.plan) : ""}</div></td>
                  <td className="hidden px-4 py-3 mono text-xs text-zinc-500 lg:table-cell">{formatDateTime(r.createdAt)}</td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={r.status}
                      disabled={busy === r.id}
                      onChange={(e) => setStatus(r, e.target.value as WaitlistStatus)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 outline-none ${STATUS_STYLE[r.status]}`}
                      aria-label={`Status for ${r.name}`}
                    >
                      {WAITLIST_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <a href={`https://t.me/${r.telegram}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/12 px-3 py-1.5 text-xs font-medium text-sky-200 ring-1 ring-sky-500/30 hover:bg-sky-500/20">
                      <Send className="h-3.5 w-3.5" /> Telegram
                    </a>
                  </td>
                </tr>
                {open === r.id && (
                  <tr className="bg-white/[0.02]">
                    <td colSpan={5} className="px-4 py-3 text-sm text-zinc-400">
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        <div><span className="text-zinc-500">Wants:</span> {r.interests.map((i) => label(INTERESTS, i)).join(", ") || "-"}</div>
                        <div><span className="text-zinc-500">Country:</span> {r.country || "-"}</div>
                        <div><span className="text-zinc-500">Heard from:</span> {r.source || "-"}</div>
                        <div className="sm:col-span-2 whitespace-pre-line"><span className="text-zinc-500">About them:</span> {r.about}</div>
                        <div className="sm:col-span-2"><span className="text-zinc-500">Why:</span> {r.reason || "-"}</div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
