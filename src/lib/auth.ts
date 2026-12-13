import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken, type Session } from "./session";
import { findUserById, type UserRecord } from "./server/users";

export type AuthUser = {
  session: Session;
  user: UserRecord;
};

/**
 * Reads and fully validates the session: signature, expiry, the user still
 * exists, is active, and has not had their sessions revoked.
 *
 * The proxy only checks the signature (it must stay cheap). Every API route
 * and server action that needs an identity uses this function, so a disabled
 * account loses access as soon as its next request arrives.
 */
export async function getAuth(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token, process.env.AUTH_SECRET);
  if (!session) return null;

  const user = await findUserById(session.u);
  if (!user || !user.active) return null;
  if (user.sessionVersion !== session.sv) return null;

  return { session, user };
}

/** Convenience wrapper for routes that only need the identity. */
export async function getSession(): Promise<Session | null> {
  return (await getAuth())?.session ?? null;
}
