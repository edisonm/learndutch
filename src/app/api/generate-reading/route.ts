import { NextResponse, type NextRequest } from "next/server";
import { unitById } from "@/content/units";
import type { Unit } from "@/content/types";
import { LOCALES, type Localized } from "@/i18n/locales";
import { complete, LlmError, parseJsonReply } from "@/lib/llm";
import { getAuth } from "@/lib/auth";
import { consumeQuota, quotaExceededResponse } from "@/lib/server/ai-quota";
import type { Reading, ReadingQuestion } from "@/lib/db";

const MAX_TEXT = 1500;
const MAX_SHORT = 300;
const MAX_OPTION = 160;
const QUESTIONS = 3;

function isText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

function localized(value: unknown, max: number): Localized<string> | null {
  if (typeof value !== "object" || value === null) return null;
  const out = {} as Localized<string>;
  for (const locale of LOCALES) {
    const text = (value as Record<string, unknown>)[locale];
    if (!isText(text, max)) return null;
    out[locale] = text.trim();
  }
  return out;
}

function toQuestion(item: unknown): ReadingQuestion | null {
  if (typeof item !== "object" || item === null) return null;
  const { question, options, answer, explanation } = item as Record<string, unknown>;
  if (!isText(question, MAX_SHORT) || !Array.isArray(options)) return null;
  if (options.length < 2 || options.length > 4 || !options.every((o) => isText(o, MAX_OPTION))) return null;
  const texts = options.map((o) => (o as string).trim());
  if (new Set(texts).size !== texts.length) return null;
  if (typeof answer !== "number" || !Number.isInteger(answer) || answer < 0 || answer >= texts.length) return null;
  const expl = localized(explanation, MAX_SHORT);
  if (!expl) return null;
  return { question: question.trim(), options: texts, answer, explanation: expl };
}

function systemPrompt(unit: Unit, situation: string, avoidTitles: string[]): string {
  const avoid =
    avoidTitles.length > 0
      ? [`Do not reuse these earlier titles or their topics: ${avoidTitles.map((t) => `"${t}"`).join(", ")}.`]
      : [];
  return [
    "You write short Dutch reading texts for an adult learner.",
    `The learner is working at CEFR level ${unit.level}.`,
    `The current unit is "${unit.title.en}".`,
    `Write one realistic Dutch text of 80 to 120 words about this situation: "${situation}". Use common vocabulary at ${unit.level} level, and give it a short title.`,
    ...avoid,
    `Then write exactly ${QUESTIONS} multiple-choice comprehension questions about the text. Each has 2 to 4 distinct options in Dutch, exactly one correct, and a one-sentence explanation of the answer in English (en), Spanish (es) and Dutch (nl).`,
    "The text and the questions and options are in Dutch. The title is in Dutch.",
    "The text must be original. Do not reproduce passages from any textbook.",
    "Reply with only a JSON object, no markdown, in this shape:",
    '{"title":"Een dag op de markt","text":"Elke zaterdag ga ik naar de markt...","questions":[{"question":"Waar gaat de schrijver naartoe?","options":["Naar de markt","Naar school"],"answer":0,"explanation":{"en":"The text says the writer goes to the market.","es":"El texto dice que la persona va al mercado.","nl":"In de tekst gaat de schrijver naar de markt."}}]}',
  ].join("\n");
}

function parseReading(raw: string, unit: Unit): Reading {
  const data = parseJsonReply(raw);
  const record = (data ?? {}) as Record<string, unknown>;
  const questions = Array.isArray(record.questions)
    ? record.questions.map(toQuestion).filter((q): q is ReadingQuestion => q !== null)
    : [];

  if (!isText(record.title, MAX_SHORT) || !isText(record.text, MAX_TEXT) || questions.length < QUESTIONS) {
    throw new LlmError("The AI returned an incomplete reading. Try again.", 502);
  }

  return {
    id: `gen-reading-${unit.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    unit: unit.id,
    title: record.title.trim(),
    text: record.text.trim(),
    questions: questions.slice(0, QUESTIONS),
  };
}

export async function POST(request: NextRequest) {
  const auth = await getAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { unit?: unknown; avoid?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const unit = unitById(typeof body.unit === "string" ? body.unit : null);
  if (!unit) {
    return Response.json({ error: "Unknown unit." }, { status: 400 });
  }

  const avoidTitles = Array.isArray(body.avoid)
    ? body.avoid.filter((t): t is string => typeof t === "string" && t.trim().length > 0).slice(0, 30)
    : [];
  const situation = unit.situations[Math.floor(Math.random() * unit.situations.length)];

  try {
    const quota = await consumeQuota(auth.user.id);
    if (!quota.allowed) return quotaExceededResponse();

    const raw = await complete(
      [
        { role: "system", content: systemPrompt(unit, situation, avoidTitles) },
        { role: "user", content: "Write the reading now." },
      ],
      { maxTokens: 8000, temperature: 0.7, json: true },
    );
    return Response.json({ reading: parseReading(raw, unit) });
  } catch (e) {
    if (e instanceof LlmError) {
      return Response.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}
