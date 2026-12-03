// Member suspension (audit R-11): the parts that are safe in the browser.
// No database import here - the login form and the dashboard read these.
// The server-side check lives in ./suspension.ts.
//
// One rule, used by every gate: a member is suspended while `suspendedAt` is
// set and `suspendedUntil` is either null (permanent) or still in the future.
// A temporary suspension therefore lifts itself; nothing has to run at expiry.

/** The error code NextAuth hands back to the login form for a suspended account. */
export const SUSPENDED_ERROR = "AccountSuspended";

/** Shown wherever a suspended member is turned away. No em dashes (site copy). */
export const SUSPENDED_MESSAGE =
  "This account is suspended. If you think this is a mistake, email hi@xyzcrypto.io.";

export type SuspensionFields = {
  suspendedAt: Date | string | null;
  suspendedUntil: Date | string | null;
};

const ms = (d: Date | string) => (d instanceof Date ? d.getTime() : new Date(d).getTime());

export function isSuspended(u: Partial<SuspensionFields> | null | undefined, now = Date.now()): boolean {
  if (!u?.suspendedAt) return false;
  if (!u.suspendedUntil) return true;
  return ms(u.suspendedUntil) > now;
}

/** Longest temporary suspension staff can set, in days. Longer means permanent. */
export const MAX_SUSPEND_DAYS = 365;

export function suspendedUntilFrom(days: number | null, now = Date.now()): Date | null {
  return days === null ? null : new Date(now + days * 86_400_000);
}
