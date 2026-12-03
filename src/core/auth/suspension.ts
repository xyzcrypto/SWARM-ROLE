import "server-only";
import { prisma } from "@/lib/prisma";
import { isSuspended } from "./suspension-shared";

export * from "./suspension-shared";

// Member suspension (audit R-11), server side.
//
// The gates are: password login and OTP signup completion in `authorize()`,
// OAuth in the `signIn` callback, and the 60s token refresh in the `jwt`
// callback (which is what ends a login that already exists). API routes do not
// check this themselves: they read the token, and the refresh empties it.

/**
 * Is this account suspended right now? Looked up by id or email.
 *
 * Fails OPEN: a DB error, or a database that does not have the columns yet,
 * reads as "not suspended". That is the same degradation every other auth
 * check here makes (a blip must never lock members out), and it is what lets
 * this deploy before its migration without blocking every sign-in.
 */
export async function accountSuspended(where: { id: string } | { email: string }): Promise<boolean> {
  const row = await prisma.user
    .findUnique({ where, select: { suspendedAt: true, suspendedUntil: true } })
    .catch(() => null);
  return isSuspended(row);
}
