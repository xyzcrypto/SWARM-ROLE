import "server-only";
import { createHash } from "node:crypto";
import { bumpCounter, clearCounter, readCounter } from "@core/ratelimit/ratelimit";

/**
 * Sign-in lockouts that a stranger cannot turn against a member (audit F-24).
 *
 * Before, five wrong passwords from ANYWHERE locked the account for 15
 * minutes, so anyone who knew a member's email could keep them locked out
 * indefinitely. Now there are two layers:
 *
 *  1. PAIR lock (here, in Redis): five failures for one email from one IP
 *     block that IP for that account for 15 minutes. The member, on their own
 *     network, is unaffected.
 *  2. ACCOUNT lock (auth.ts, in the database): only after ACCOUNT_LOCK_AFTER
 *     failures in a row from any mix of IPs, which a single attacker can no
 *     longer reach because of layer 1, and which the 5/min per-account limiter
 *     makes slow for a distributed one. The member is emailed when it happens.
 *
 * The key is a hash, so Redis never holds a member's email or IP in clear.
 */
export const PAIR_LOCK_AFTER = 5;
export const PAIR_WINDOW_SEC = 15 * 60;
export const ACCOUNT_LOCK_AFTER = 20;
export const ACCOUNT_LOCK_MS = 15 * 60 * 1000;

const pairKey = (email: string, ip: string) =>
  `xyz:loginfail:${createHash("sha256").update(`${email.toLowerCase()}|${ip}`).digest("hex").slice(0, 40)}`;

export async function pairLocked(email: string, ip: string): Promise<boolean> {
  return (await readCounter(pairKey(email, ip))) >= PAIR_LOCK_AFTER;
}

export async function recordPairFailure(email: string, ip: string): Promise<void> {
  await bumpCounter(pairKey(email, ip), PAIR_WINDOW_SEC);
}

export async function clearPair(email: string, ip: string): Promise<void> {
  await clearCounter(pairKey(email, ip));
}
