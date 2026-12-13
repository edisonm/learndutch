const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_KEYS = 5000;

type Entry = { count: number; reset: number };

const attempts = new Map<string, Entry>();

function bump(key: string, now: number): Entry {
  const current = attempts.get(key);
  if (!current || current.reset <= now) {
    const entry: Entry = { count: 1, reset: now + WINDOW_MS };
    attempts.set(key, entry);
    return entry;
  }
  current.count += 1;
  return current;
}

/** Blocks a login attempt after too many failures for this IP or account. */
export function isRateLimited(key: string, now = Date.now()): boolean {
  const current = attempts.get(key);
  if (!current) return false;
  if (current.reset <= now) {
    attempts.delete(key);
    return false;
  }
  return current.count >= MAX_ATTEMPTS;
}

export function recordFailure(key: string, now = Date.now()): void {
  bump(key, now);
  if (attempts.size > MAX_KEYS) {
    for (const [entryKey, entry] of attempts) {
      if (entry.reset <= now) attempts.delete(entryKey);
    }
  }
}

export function clearFailures(key: string): void {
  attempts.delete(key);
}
