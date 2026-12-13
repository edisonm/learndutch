import type { UnitId } from "@/content/types";
import type { Lesson } from "@/content/grammar";
import type { VocabCard } from "@/content/vocab";
import type { Reading } from "@/lib/db";
import type { Locale } from "@/i18n/locales";

export type ChatMode = "correct" | "chat";
export type ChatMessage = { role: "user" | "assistant"; content: string };

async function readJson<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    // This helper is shared by client event handlers, so there is no router here.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (typeof window !== "undefined") window.location.assign("/login");
    throw new Error("Session expired.");
  }
  return (await res.json()) as T;
}

export async function askAI(
  mode: ChatMode,
  messages: ChatMessage[],
  locale: Locale,
  unit: UnitId,
): Promise<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode, messages, locale, unit }),
  });
  const data = await readJson<{ reply?: string; error?: string }>(res);
  if (!res.ok || !data.reply) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data.reply;
}

export async function generateVocab(unit: UnitId, count: number, avoid: string[]): Promise<VocabCard[]> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ unit, count, avoid }),
  });
  const data = await readJson<{ cards?: VocabCard[]; error?: string }>(res);
  if (!res.ok || !data.cards) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data.cards;
}

export async function generateReading(unit: UnitId, avoid: string[]): Promise<Reading> {
  const res = await fetch("/api/generate-reading", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ unit, avoid }),
  });
  const data = await readJson<{ reading?: Reading; error?: string }>(res);
  if (!res.ok || !data.reading) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data.reading;
}

export async function generateLesson(unit: UnitId): Promise<Lesson> {
  const res = await fetch("/api/generate-grammar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ unit }),
  });
  const data = await readJson<{ lesson?: Lesson; error?: string }>(res);
  if (!res.ok || !data.lesson) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data.lesson;
}

export type GeneratedPrepositionSentence = { combination: string; prompt: string; answer: string };

export async function generatePrepositionSentences(unit: UnitId): Promise<GeneratedPrepositionSentence[]> {
  const res = await fetch("/api/generate-prepositions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ unit }),
  });
  const data = await readJson<{ sentences?: GeneratedPrepositionSentence[]; error?: string }>(res);
  if (!res.ok || !data.sentences) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data.sentences;
}
