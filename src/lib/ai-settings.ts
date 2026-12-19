import { useSyncExternalStore } from "react";
import { readScoped, removeScoped as removeStoredScoped, writeScoped } from "./current-user";
import {
  getAiCapability,
  subscribeAiCapability,
  type AiCapability,
} from "./ai-capability";

export const DEFAULT_AI_BASE_URL = "https://api.openai.com/v1";

const KEY_NAME = "ai.key";
const BASE_URL_NAME = "ai.baseUrl";
const MODEL_NAME = "ai.model";
const listeners = new Set<() => void>();

export type AiSettings = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

export type AiAccessReason = "ok" | "needs-key" | "signin" | "disabled" | "unknown";

export type AiAccess = {
  enabled: boolean;
  reason: AiAccessReason;
  capability: AiCapability | null;
  settings: AiSettings;
  /** True when calls will use a user-supplied key instead of the server key. */
  usesUserKey: boolean;
};

let cachedSettings: AiSettings | null = null;

function notify(): void {
  cachedSettings = null;
  listeners.forEach((callback) => callback());
}

function removeScoped(name: string): void {
  try {
    removeStoredScoped(name);
  } catch {
    // Ignore storage failures (private mode).
  }
}

export function getAiSettings(): AiSettings {
  const next: AiSettings = {
    apiKey: readScoped(KEY_NAME) ?? "",
    baseUrl: readScoped(BASE_URL_NAME) || DEFAULT_AI_BASE_URL,
    model: readScoped(MODEL_NAME) ?? "",
  };
  if (
    cachedSettings &&
    cachedSettings.apiKey === next.apiKey &&
    cachedSettings.baseUrl === next.baseUrl &&
    cachedSettings.model === next.model
  ) {
    return cachedSettings;
  }
  cachedSettings = next;
  return cachedSettings;
}

export function saveAiSettings(settings: AiSettings): void {
  const apiKey = settings.apiKey.trim();
  const baseUrl = settings.baseUrl.trim() || DEFAULT_AI_BASE_URL;
  const model = settings.model.trim();
  if (apiKey) writeScoped(KEY_NAME, apiKey);
  else removeScoped(KEY_NAME);
  writeScoped(BASE_URL_NAME, baseUrl);
  if (model) writeScoped(MODEL_NAME, model);
  else removeScoped(MODEL_NAME);
  notify();
}

export function clearAiKey(): void {
  removeScoped(KEY_NAME);
  notify();
}

/** Validates user-entered BYOK settings before saving. Returns an error code or null. */
export function validateAiSettings(settings: AiSettings): "baseUrl" | "model" | null {
  const baseUrl = settings.baseUrl.trim() || DEFAULT_AI_BASE_URL;
  try {
    const parsed = new URL(baseUrl);
    if (parsed.protocol !== "https:") return "baseUrl";
    if (parsed.username || parsed.password) return "baseUrl";
  } catch {
    return "baseUrl";
  }
  if (settings.apiKey.trim() && !settings.model.trim()) return "model";
  return null;
}

/**
 * Resolves whether AI calls can be made with the current server capability and
 * locally saved settings. `unknown` means `/api/me` has not answered yet.
 */
export function resolveAiAccess(
  capability: AiCapability | null,
  settings: AiSettings,
): AiAccess {
  const hasKey = settings.apiKey.trim().length > 0;
  if (!capability) {
    return {
      enabled: hasKey,
      reason: hasKey ? "ok" : "unknown",
      capability: null,
      settings,
      usesUserKey: hasKey,
    };
  }
  if (capability.mode === "off") {
    return { enabled: false, reason: "disabled", capability, settings, usesUserKey: false };
  }
  if (capability.authenticated === false) {
    if (capability.allowUserKey && hasKey) {
      return { enabled: true, reason: "ok", capability, settings, usesUserKey: true };
    }
    if (capability.allowUserKey) {
      return { enabled: false, reason: "needs-key", capability, settings, usesUserKey: false };
    }
    return { enabled: false, reason: "signin", capability, settings, usesUserKey: false };
  }
  const userAllowed = capability.allowUserKey && hasKey;
  if (userAllowed) {
    return { enabled: true, reason: "ok", capability, settings, usesUserKey: true };
  }
  if (capability.serverKey) {
    return { enabled: true, reason: "ok", capability, settings, usesUserKey: false };
  }
  if (capability.allowUserKey) {
    return { enabled: false, reason: "needs-key", capability, settings, usesUserKey: false };
  }
  return { enabled: false, reason: "disabled", capability, settings, usesUserKey: false };
}

/** Headers for a user-supplied key request, or empty when user keys are disallowed. */
export function aiRequestHeaders(settings?: AiSettings): Record<string, string> {
  const capability = getAiCapability();
  if (capability && !capability.allowUserKey) return {};
  const current = settings ?? getAiSettings();
  if (!current.apiKey.trim()) return {};
  return {
    Authorization: `Bearer ${current.apiKey.trim()}`,
    "X-AI-Base-URL": current.baseUrl.trim() || DEFAULT_AI_BASE_URL,
    "X-AI-Model": current.model.trim(),
  };
}

export function subscribeAiSettings(callback: () => void): () => void {
  listeners.add(callback);
  const unsubscribeCapability = subscribeAiCapability(callback);
  return () => {
    listeners.delete(callback);
    unsubscribeCapability();
  };
}

export function useAiSettings(): AiSettings {
  return useSyncExternalStore(subscribeAiSettings, getAiSettings, getAiSettings);
}

export function useAiAccess(): AiAccess {
  const settings = useAiSettings();
  const capability = useSyncExternalStore(
    subscribeAiCapability,
    getAiCapability,
    getAiCapability,
  );
  return resolveAiAccess(capability, settings);
}
