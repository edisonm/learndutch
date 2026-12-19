/**
 * AI capability advertised by the server (`/api/me`). It never contains a key;
 * it only says which key sources the current deployment allows.
 */
export type AiMode = "server" | "byok" | "both" | "off";

export type AiCapability = {
  mode: AiMode;
  /** A server-side API key is configured. */
  serverKey: boolean;
  /** Users may save a personal key in this browser. */
  allowUserKey: boolean;
  /** Signed-in users on the intranet may fetch the company key. */
  intranetKey?: boolean;
  /** Intranet-only endpoint URL; only present for signed-in users. */
  intranetKeyUrl?: string;
  /** False for guest mode; guests may only use their own key. */
  authenticated?: boolean;
};

let capability: AiCapability | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((callback) => callback());
}

export function setAiCapability(next: AiCapability | null): void {
  capability = next;
  notify();
}

export function getAiCapability(): AiCapability | null {
  return capability;
}

export function subscribeAiCapability(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}
