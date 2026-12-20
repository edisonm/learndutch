import type { UnitId } from "@/content/types";
import type { Lesson } from "@/content/grammar";
import type { VocabCard } from "@/content/vocab";
import type { Reading } from "@/lib/db";
import type { Locale } from "@/i18n/locales";
import { getAiCapability } from "./ai-capability";
import { aiRequestHeaders, getAiSettings, type AiSettings } from "./ai-settings";
import { activeUserId, clearCurrentUser } from "./current-user";

export type ChatMode = "correct" | "chat";
export type ChatMessage = { role: "user" | "assistant"; content: string };

type AssignedAiRoute =
  | "chat"
  | "generate"
  | "generate-grammar"
  | "generate-reading"
  | "generate-prepositions"
  | "ai-test";

type AssignedAiRequest = {
  model: string;
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  max_tokens: number;
  temperature: number;
  response_format?: { type: "json_object" };
  reasoning_effort?: string;
};

type PreparedAssignedAiResponse = {
  request?: AssignedAiRequest;
  connection?: { baseUrl?: string; apiKey?: string };
  error?: string;
};

const ASSIGNED_AI_TIMEOUT_MS = 310_000;
const MAX_AI_RESPONSE_CHARS = 4 * 1024 * 1024;

async function postAi(path: string, body: unknown): Promise<Response> {
  return fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...aiRequestHeaders() },
    body: JSON.stringify(body),
  });
}

/** Returns true when a signed-in session expired and the app is reloading. */
function handleUnauthorized(): boolean {
  if (typeof window === "undefined" || !activeUserId()) return false;
  clearCurrentUser();
  window.location.reload();
  return true;
}

async function readJson<T>(res: Response): Promise<T> {
  if (res.status === 401 && handleUnauthorized()) {
    throw new Error("Session expired.");
  }
  return (await res.json()) as T;
}

/**
 * True when AI calls should use the signed-in user's assigned OpenAI-compatible
 * AI server through prepare → direct server → complete. A saved/passed personal
 * key always takes precedence.
 */
function shouldUseAssignedAi(settings?: AiSettings): boolean {
  const capability = getAiCapability();
  if (!capability || capability.authenticated === false) return false;
  if (!capability.assignedAi) return false;
  const current = settings ?? getAiSettings();
  if (current.apiKey.trim()) return false;
  return true;
}

function extractAiErrorDetail(record: Record<string, unknown> | null): string {
  let detail = "";
  if (record && typeof record.error === "object" && record.error !== null) {
    const message = (record.error as { message?: unknown }).message;
    if (typeof message === "string") detail = message;
  } else if (record && typeof record.error === "string") {
    detail = record.error;
  } else if (record && typeof record.detail === "string") {
    detail = record.detail;
  }
  return detail.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
}

/**
 * Runs one AI operation through the public prepare/complete routes and the
 * user's assigned AI server. The browser calls the server directly; the key is
 * never written to storage or logs by the app.
 */
async function assignedAiRequest<T>(
  route: AssignedAiRoute,
  body: Record<string, unknown>,
): Promise<T> {
  const prepareRes = await fetch("/api/ai-prepare", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ route, body }),
  });
  const prepared = await readJson<PreparedAssignedAiResponse>(prepareRes);
  if (!prepareRes.ok || !prepared.request) {
    throw new Error(prepared.error ?? "Request failed.");
  }
  const baseUrl = prepared.connection?.baseUrl?.trim() ?? "";
  const apiKey = prepared.connection?.apiKey?.trim() ?? "";
  if (!baseUrl || !apiKey) {
    throw new Error("No AI server is assigned to your account.");
  }
  let endpoint: string;
  try {
    const parsed = new URL(baseUrl);
    if (parsed.protocol !== "https:") throw new Error("invalid protocol");
    endpoint = baseUrl.replace(/\/+$/, "") + "/chat/completions";
  } catch {
    throw new Error("The AI server assigned to your account has an invalid URL.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ASSIGNED_AI_TIMEOUT_MS);
  let aiRes: Response;
  try {
    aiRes = await fetch(endpoint, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(prepared.request),
      signal: controller.signal,
    });
  } catch {
    throw new Error(
      "The AI server could not be reached. Check your network or VPN connection and try again.",
    );
  } finally {
    clearTimeout(timer);
  }

  let rawResponse: string;
  try {
    rawResponse = await aiRes.text();
  } catch {
    throw new Error("The AI server returned an invalid response.");
  }
  if (rawResponse.length > MAX_AI_RESPONSE_CHARS) {
    throw new Error("The AI server returned too much data.");
  }
  let parsedResponse: unknown = null;
  try {
    parsedResponse = rawResponse ? JSON.parse(rawResponse) : null;
  } catch {
    parsedResponse = null;
  }
  const record =
    parsedResponse && typeof parsedResponse === "object"
      ? (parsedResponse as Record<string, unknown>)
      : null;
  if (!aiRes.ok) {
    const detail = extractAiErrorDetail(record).replaceAll(apiKey, "[redacted]").slice(0, 300);
    if (aiRes.status === 401 || aiRes.status === 403) {
      throw new Error(
        "The AI server assigned to your account rejected the key. Ask an administrator to update it.",
      );
    }
    if (aiRes.status === 429) {
      throw new Error(detail || "The AI server rate or budget limit was reached. Try again later.");
    }
    throw new Error(detail || `The AI server returned an error (${aiRes.status}).`);
  }
  if (!record) {
    throw new Error("The AI server returned an invalid response.");
  }
  const choices = record.choices;
  const choice =
    Array.isArray(choices) && choices.length > 0 && choices[0] && typeof choices[0] === "object"
      ? (choices[0] as Record<string, unknown>)
      : null;
  if (!choice) {
    throw new Error("The AI returned an empty reply.");
  }
  if (choice.finish_reason === "length") {
    throw new Error("The AI reply was cut off before it finished. Try again.");
  }
  const message =
    choice.message && typeof choice.message === "object"
      ? (choice.message as Record<string, unknown>)
      : null;
  const content = message?.content;
  if (typeof content !== "string" || content.trim() === "") {
    throw new Error("The AI returned an empty reply.");
  }
  const reply = content.trim();
  if (reply.length > MAX_AI_RESPONSE_CHARS) {
    throw new Error("The AI server returned too much data.");
  }

  const completeRes = await fetch("/api/ai-complete", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ route, body, raw: reply }),
  });
  const completed = await readJson<T & { error?: string }>(completeRes);
  if (!completeRes.ok) {
    throw new Error(completed.error ?? "Request failed.");
  }
  return completed;
}

export async function askAI(
  mode: ChatMode,
  messages: ChatMessage[],
  locale: Locale,
  unit: UnitId,
): Promise<string> {
  const body = { mode, messages, locale, unit };
  if (shouldUseAssignedAi()) {
    const data = await assignedAiRequest<{ reply?: string; error?: string }>("chat", body);
    if (!data.reply) {
      throw new Error(data.error ?? "Request failed.");
    }
    return data.reply;
  }
  const res = await postAi("/api/chat", body);
  const data = await readJson<{ reply?: string; error?: string }>(res);
  if (!res.ok || !data.reply) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data.reply;
}

export async function generateVocab(unit: UnitId, count: number, avoid: string[]): Promise<VocabCard[]> {
  const body = { unit, count, avoid };
  if (shouldUseAssignedAi()) {
    const data = await assignedAiRequest<{ cards?: VocabCard[]; error?: string }>("generate", body);
    if (!data.cards) {
      throw new Error(data.error ?? "Request failed.");
    }
    return data.cards;
  }
  const res = await postAi("/api/generate", body);
  const data = await readJson<{ cards?: VocabCard[]; error?: string }>(res);
  if (!res.ok || !data.cards) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data.cards;
}

export async function generateReading(unit: UnitId, avoid: string[]): Promise<Reading> {
  const body = { unit, avoid };
  if (shouldUseAssignedAi()) {
    const data = await assignedAiRequest<{ reading?: Reading; error?: string }>(
      "generate-reading",
      body,
    );
    if (!data.reading) {
      throw new Error(data.error ?? "Request failed.");
    }
    return data.reading;
  }
  const res = await postAi("/api/generate-reading", body);
  const data = await readJson<{ reading?: Reading; error?: string }>(res);
  if (!res.ok || !data.reading) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data.reading;
}

export async function generateLesson(unit: UnitId): Promise<Lesson> {
  const body = { unit };
  if (shouldUseAssignedAi()) {
    const data = await assignedAiRequest<{ lesson?: Lesson; error?: string }>(
      "generate-grammar",
      body,
    );
    if (!data.lesson) {
      throw new Error(data.error ?? "Request failed.");
    }
    return data.lesson;
  }
  const res = await postAi("/api/generate-grammar", body);
  const data = await readJson<{ lesson?: Lesson; error?: string }>(res);
  if (!res.ok || !data.lesson) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data.lesson;
}

export type GeneratedPrepositionSentence = { combination: string; prompt: string; answer: string };

export async function generatePrepositionSentences(unit: UnitId): Promise<GeneratedPrepositionSentence[]> {
  const body = { unit };
  if (shouldUseAssignedAi()) {
    const data = await assignedAiRequest<{
      sentences?: GeneratedPrepositionSentence[];
      error?: string;
    }>("generate-prepositions", body);
    if (!data.sentences) {
      throw new Error(data.error ?? "Request failed.");
    }
    return data.sentences;
  }
  const res = await postAi("/api/generate-prepositions", body);
  const data = await readJson<{ sentences?: GeneratedPrepositionSentence[]; error?: string }>(res);
  if (!res.ok || !data.sentences) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data.sentences;
}

/** Sends a minimal completion with the given (possibly unsaved) settings. */
export async function testAiConnection(settings: AiSettings): Promise<void> {
  if (shouldUseAssignedAi(settings)) {
    const data = await assignedAiRequest<{ ok?: boolean; error?: string }>("ai-test", {});
    if (!data.ok) {
      throw new Error(data.error ?? "Request failed.");
    }
    return;
  }
  const res = await fetch("/api/ai-test", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...aiRequestHeaders(settings) },
    body: "{}",
  });
  const data = await readJson<{ ok?: boolean; error?: string }>(res);
  if (!res.ok || !data.ok) {
    throw new Error(data.error ?? "Request failed.");
  }
}
