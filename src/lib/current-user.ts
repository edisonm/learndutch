import { setAiCapability, type AiCapability } from "./ai-capability";

export type CurrentUser = {
  id: string;
  username: string;
  displayName: string;
  role: "admin" | "member";
  ai?: AiCapability;
};

const ACTIVE_USER_KEY = "learndutch.activeUser";

/**
 * The browser-wide marker for which account owns the local data. It is written
 * after a successful sync with the server (so it never claims an account the
 * server did not confirm) and cleared on logout.
 */
let activeUser: string | null = null;

function readStoredActiveUser(): string | null {
  try {
    return localStorage.getItem(ACTIVE_USER_KEY);
  } catch {
    return null;
  }
}

/** Resolves the current account, or null when signed out or offline with no marker. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (typeof window === "undefined") return null;

  try {
    const res = await fetch("/api/me", { cache: "no-store" });
    if (res.status === 401) {
      clearCurrentUser();
      return null;
    }
    if (!res.ok) throw new Error(`me failed (${res.status})`);
    const user = (await res.json()) as CurrentUser;
    setCurrentUser(user.id);
    setAiCapability(user.ai ?? null);
    return user;
  } catch {
    // Offline (or the server is unreachable): fall back to the last confirmed
    // account so the offline app shell keeps working.
    const id = activeUser ?? readStoredActiveUser();
    return id ? { id, username: id, displayName: id, role: "member" } : null;
  }
}

/** Synchronous hint for code that cannot await, e.g. IndexedDB construction. */
export function activeUserId(): string | null {
  if (typeof window === "undefined") return null;
  return activeUser ?? readStoredActiveUser();
}

export function setCurrentUser(id: string): void {
  activeUser = id;
  try {
    localStorage.setItem(ACTIVE_USER_KEY, id);
  } catch {
    // Storage can be unavailable in private modes; the in-memory value is enough.
  }
}

export function clearCurrentUser(): void {
  activeUser = null;
  setAiCapability(null);
  try {
    localStorage.removeItem(ACTIVE_USER_KEY);
  } catch {
    // Ignore.
  }
}

/**
 * Namespaces a localStorage key per account, so preferences (theme, locale,
 * unit) never leak from one user to the next on a shared device.
 */
export function scopedKey(name: string): string {
  return `learndutch.${activeUserId() ?? "anonymous"}.${name}`;
}

export function readScoped(name: string): string | null {
  try {
    return localStorage.getItem(scopedKey(name));
  } catch {
    return null;
  }
}

export function writeScoped(name: string, value: string): void {
  try {
    localStorage.setItem(scopedKey(name), value);
  } catch {
    // Ignore.
  }
}

export function removeScoped(name: string): void {
  try {
    localStorage.removeItem(scopedKey(name));
  } catch {
    // Ignore.
  }
}

/** Reads a scoped value, migrating a legacy unscoped key on first use. */
export function readScopedWithLegacy(name: string, legacyKey: string): string | null {
  const scoped = readScoped(name);
  if (scoped !== null) return scoped;
  try {
    const legacy = localStorage.getItem(legacyKey);
    if (legacy !== null) writeScoped(name, legacy);
    return legacy;
  } catch {
    return null;
  }
}
