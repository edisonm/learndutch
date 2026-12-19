import { useSyncExternalStore } from "react";
import { readScoped, removeScoped as removeStoredScoped, writeScoped } from "./current-user";
import {
  getAiCapability,
  subscribeAiCapability,
  type AiCapability,
} from "./ai-capability";
import {
  getIntranetKeyState,
  useIntranetKeyState,
  type IntranetKeyState,
} from "./intranet-key";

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

export type AiKeySource = "personal" | "intranet" | "server";

export type AiAccess = {
  enabled: boolean;
  reason: AiAccessReason;
  capability: AiCapability | null;
  settings: AiSettings;
  /** True when calls will use a browser-held key instead of the server key. */
  usesUserKey: boolean;
  /** Which credential the request will use when enabled. */
  keySource: AiKeySource | null;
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
  intranet: IntranetKeyState = getIntranetKeyState(),
): AiAccess {
  const hasPersonalKey = settings.apiKey.trim().length > 0;
  const hasIntranetKey = intranet.status === "available" && intranet.credentials !== null;
  const personal = (): AiAccess => ({
    enabled: true,
    reason: "ok",
    capability,
    settings,
    usesUserKey: true,
    keySource: "personal",
  });
  const companyIntranet = (): AiAccess => ({
    enabled: true,
    reason: "ok",
    capability,
    settings,
    usesUserKey: true,
    keySource: "intranet",
  });
  const denied = (reason: AiAccessReason, source: AiKeySource | null = null): AiAccess => ({
    enabled: false,
    reason,
    capability,
    settings,
    usesUserKey: false,
    keySource: source,
  });

  if (!capability) {
    if (hasPersonalKey) return personal();
    if (hasIntranetKey) return companyIntranet();
    return denied("unknown");
  }
  if (capability.mode === "off") {
    return denied("disabled");
  }
  if (capability.authenticated === false) {
    if (capability.allowUserKey && hasPersonalKey) return personal();
    if (capability.allowUserKey) return denied("needs-key");
    return denied("signin");
  }
  if (capability.allowUserKey && hasPersonalKey) {
    return personal();
  }
  if (capability.allowUserKey && capability.intranetKey) {
    if (hasIntranetKey) return companyIntranet();
    if (intranet.status === "loading" || intranet.status === "idle") {
      return denied("unknown");
    }
  }
  if (capability.serverKey) {
    return {
      enabled: true,
      reason: "ok",
      capability,
      settings,
      usesUserKey: false,
      keySource: "server",
    };
  }
  if (capability.allowUserKey) {
    return denied("needs-key");
  }
  return denied("disabled");
}

/**
 * Headers for a browser-held key request (personal key first, then the
 * intranet company key), or empty when no browser key is available/allowed.
 */
export function aiRequestHeaders(settings?: AiSettings): Record<string, string> {
  const capability = getAiCapability();
  if (capability && !capability.allowUserKey) return {};
  const current = settings ?? getAiSettings();
  let apiKey = current.apiKey.trim();
  let baseUrl = current.baseUrl.trim() || DEFAULT_AI_BASE_URL;
  let model = current.model.trim();
  if (!apiKey && capability?.intranetKey) {
    const intranet = getIntranetKeyState();
    if (intranet.status === "available" && intranet.credentials) {
      apiKey = intranet.credentials.apiKey;
      baseUrl = intranet.credentials.baseUrl;
      model = intranet.credentials.model;
    }
  }
  if (!apiKey) return {};
  return {
    Authorization: `Bearer ${apiKey}`,
    "X-AI-Base-URL": baseUrl,
    "X-AI-Model": model,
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
  const intranet = useIntranetKeyState();
  return resolveAiAccess(capability, settings, intranet);
}
