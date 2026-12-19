import { applySnapshot, readSnapshot } from "./backup";
import { mergeSnapshots } from "./merge";
import { emptySnapshot, sanitizeSnapshot, type Snapshot } from "./snapshot";
import { activeUserId, clearCurrentUser, getCurrentUser } from "./current-user";

type ServerState = {
  rev: number;
  updatedAt: string | null;
  data: Snapshot;
};

const SYNC_DEBOUNCE_MS = 1000;
const MAX_ATTEMPTS = 3;

let running: Promise<void> | null = null;
let pending = false;
let timer: ReturnType<typeof setTimeout> | undefined;

async function request(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(path, { cache: "no-store", ...init });
  if (res.status === 401) {
    clearCurrentUser();
    // Reload into guest mode; account and guest databases are kept separate.
    if (typeof window !== "undefined") window.location.reload();
    throw new Error("Session expired.");
  }
  return res;
}

async function pullMergePush(): Promise<void> {
  // Resolve the account before touching IndexedDB: getDb() picks the
  // per-user database from it, so one user's data is never read for another.
  const user = await getCurrentUser();
  if (!user) {
    // Guest mode: progress stays local and is never pushed to the server.
    return;
  }

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const res = await request("/api/state");
    if (!res.ok) throw new Error(`Sync failed (${res.status}).`);
    const state = (await res.json()) as ServerState;

    const local = await readSnapshot();
    const remote = sanitizeSnapshot(state.data) ?? emptySnapshot();
    const merged = mergeSnapshots(remote, local);
    await applySnapshot(merged);

    const put = await request("/api/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ baseRev: state.rev, data: merged }),
    });
    if (put.status === 409) continue;
    if (!put.ok) throw new Error(`Sync failed (${put.status}).`);
    return;
  }
  throw new Error("Sync conflict, will retry later.");
}

/** Pulls the server copy, merges it locally, and pushes the result back. */
export function syncNow(): Promise<void> {
  if (typeof window !== "undefined" && !activeUserId()) {
    return Promise.resolve();
  }
  if (running) {
    pending = true;
    return running;
  }
  running = (async () => {
    try {
      await pullMergePush();
    } finally {
      running = null;
      if (pending) {
        pending = false;
        void syncNow().catch(() => {});
      }
    }
  })();
  return running;
}

/** Debounced background sync, safe to call from any mutation handler. */
export function scheduleSync(delayMs = SYNC_DEBOUNCE_MS): void {
  if (typeof window === "undefined") return;
  if (!activeUserId()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = undefined;
    void syncNow().catch(() => {});
  }, delayMs);
}
