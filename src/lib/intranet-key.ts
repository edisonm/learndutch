import { useSyncExternalStore } from "react";

/**
 * Credentials fetched from the intranet-only company key endpoint. They are
 * kept in memory only (never localStorage/IndexedDB/sync state) and are
 * re-fetched on reload. Only signed-in users ever trigger the fetch.
 */
export type IntranetCredentials = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

export type IntranetKeyStatus = "idle" | "loading" | "available" | "unavailable";

export type IntranetKeyState = {
  status: IntranetKeyStatus;
  credentials: IntranetCredentials | null;
  url: string | null;
};

const FETCH_TIMEOUT_MS = 2500;

const IDLE_STATE: IntranetKeyState = Object.freeze({
  status: "idle",
  credentials: null,
  url: null,
});

let state: IntranetKeyState = IDLE_STATE;
let currentUrl: string | null = null;
let requestGeneration = 0;
const listeners = new Set<() => void>();

function setState(next: IntranetKeyState): void {
  state = next;
  listeners.forEach((callback) => callback());
}

function parseCredentials(value: unknown): IntranetCredentials | null {
  if (typeof value !== "object" || value === null) return null;
  const data = value as Record<string, unknown>;
  const apiKey = typeof data.key === "string" ? data.key.trim() : "";
  const baseUrl = typeof data.baseUrl === "string" ? data.baseUrl.trim() : "";
  const model = typeof data.model === "string" ? data.model.trim() : "";
  if (!apiKey || apiKey.length > 4096 || !model || model.length > 200 || !baseUrl) {
    return null;
  }
  try {
    const parsed = new URL(baseUrl);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password || parsed.search || parsed.hash) return null;
  } catch {
    return null;
  }
  return { apiKey, baseUrl, model };
}

/**
 * Fetches the company key from the intranet endpoint. Suppresses duplicate
 * calls for the same URL; pass `force` for an explicit retry from Settings.
 */
export async function refreshIntranetKey(url: string, options?: { force?: boolean }): Promise<void> {
  const trimmed = url.trim();
  if (!trimmed) {
    clearIntranetKey();
    return;
  }
  if (
    !options?.force &&
    currentUrl === trimmed &&
    (state.status === "loading" || state.status === "available")
  ) {
    return;
  }

  const generation = ++requestGeneration;
  currentUrl = trimmed;
  setState({ status: "loading", credentials: null, url: trimmed });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(trimmed, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: "{}",
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`intranet key failed (${res.status})`);
    const parsed = parseCredentials(await res.json());
    if (!parsed) throw new Error("invalid intranet key response");
    if (generation !== requestGeneration) return;
    setState({ status: "available", credentials: parsed, url: trimmed });
  } catch {
    if (generation !== requestGeneration) return;
    setState({ status: "unavailable", credentials: null, url: trimmed });
  } finally {
    clearTimeout(timer);
  }
}

/** Retries the last configured intranet URL, if any. */
export function retryIntranetKey(): void {
  if (currentUrl) {
    void refreshIntranetKey(currentUrl, { force: true });
  }
}

export function clearIntranetKey(): void {
  requestGeneration++;
  currentUrl = null;
  if (state !== IDLE_STATE) {
    setState(IDLE_STATE);
  }
}

export function getIntranetKeyState(): IntranetKeyState {
  return state;
}

export function subscribeIntranetKey(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function useIntranetKeyState(): IntranetKeyState {
  return useSyncExternalStore(subscribeIntranetKey, getIntranetKeyState, getIntranetKeyState);
}
