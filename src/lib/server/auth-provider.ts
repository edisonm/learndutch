import { authenticateLocal, type UserRecord } from "./users";

/**
 * Authentication provider abstraction. `local` verifies a password against
 * the scrypt hash in the user registry. LDAP/AD is planned as a second
 * provider and is intentionally not implemented yet: setting AUTH_MODE=ldap
 * fails closed instead of silently accepting local passwords.
 */
export type AuthMode = "local" | "ldap";

export function authMode(): AuthMode {
  return process.env.AUTH_MODE?.trim().toLowerCase() === "ldap" ? "ldap" : "local";
}

export type AuthOutcome =
  | { ok: true; user: UserRecord }
  | { ok: false; reason: "invalid" | "inactive" | "unavailable" | "config" };

export async function authenticate(username: string, password: string): Promise<AuthOutcome> {
  switch (authMode()) {
    case "local":
      return authenticateLocal(username, password);
    case "ldap":
      // Placeholder until the AD integration lands. Never fall back to local
      // passwords here: an unreachable directory must not become a downgrade.
      return { ok: false, reason: "unavailable" };
  }
}

/** Whether the login form should offer a password reset hint. */
export function usesDirectoryAccounts(): boolean {
  return authMode() === "ldap";
}
