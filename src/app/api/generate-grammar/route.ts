import { NextResponse, type NextRequest } from "next/server";
import { unitById } from "@/content/units";
import type { Unit } from "@/content/types";
import type { Exercise, Lesson } from "@/content/grammar";
import { LOCALES, type Localized } from "@/i18n/locales";
import { complete, LlmError, parseJsonReply } from "@/lib/llm";
import { getAuth } from "@/lib/auth";
import { consumeQuota, quotaExceededResponse } from "@/lib/server/ai-quota";

const MAX_TEXT = 300;
const MAX_OPTION = 80;
const EXERCISES_PER_LESSON = 5;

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

function localizedRules(value: unknown): Localized<string[]> | null {
  if (typeof value !== "object" || value === null) return null;
  const out = {} as Localized<string[]>;
  for (const locale of LOCALES) {
    const list = (value as Record<string, unknown>)[locale];
    if (!Array.isArray(list) || list.length < 1 || list.length > 4) return null;
    if (!list.every((rule) => isText(rule, MAX_TEXT))) return null;
    out[locale] = list.map((rule) => rule.trim());
  }
  return out;
}

function toExercise(item: unknown): Exercise | null {
  if (typeof item !== "object" || item === null) return null;
  const { prompt, options, answer, explanation } = item as Record<string, unknown>;
  if (!isText(prompt, MAX_TEXT) || !Array.isArray(options)) return null;
  if (options.length < 2 || options.length > 4 || !options.every((o) => isText(o, MAX_OPTION))) return null;
  const texts = options.map((o) => (o as string).trim());
  if (new Set(texts).size !== texts.length) return null;
  if (typeof answer !== "number" || !Number.isInteger(answer) || answer < 0 || answer >= texts.length) return null;
  const expl = localized(explanation, MAX_TEXT);
  if (!expl) return null;
  return { prompt: prompt.trim(), options: texts, answer, explanation: expl };
}

function systemPrompt(unit: Unit, topic: string): string {
  return [
    "You write short Dutch grammar lessons with multiple-choice exercises for an adult learner.",
    `The learner is working at CEFR level ${unit.level}.`,
    `The current unit is "${unit.title.en}". The grammar topic for this lesson is: ${topic}.`,
    `Write a short title, 3 rules explaining the topic, and ${EXERCISES_PER_LESSON} exercises.`,
    "Each exercise is one Dutch sentence with a blank (___), with 2 to 4 options. Exactly one option is correct. Options must be different from each other.",
    "Give a one-sentence explanation of the correct answer.",
    "Write the title, the rules and the explanations in English (en), Spanish (es) and Dutch (nl). Exercise prompts and options are Dutch only.",
    "Write original sentences. Do not reproduce exercises or text from any textbook.",
    "Reply with only a JSON object, no markdown, in this shape:",
    '{"title":{"en":"Verb at the end","es":"El verbo al final","nl":"Werkwoord aan het eind"},"rules":{"en":["..."],"es":["..."],"nl":["..."]},"exercises":[{"prompt":"Ik weet dat hij ___.","options":["morgen komt","komt morgen"],"answer":0,"explanation":{"en":"After dat, the verb goes to the end.","es":"Después de dat, el verbo va al final.","nl":"Na dat gaat het werkwoord naar het eind."}}]}',
  ].join("\n");
}

function parseLesson(raw: string, unit: Unit): Lesson {
  const data = parseJsonReply(raw);
  const record = (data ?? {}) as Record<string, unknown>;
  const title = localized(record.title, MAX_TEXT);
  const rules = localizedRules(record.rules);
  const exercises = Array.isArray(record.exercises)
    ? record.exercises.map(toExercise).filter((e): e is Exercise => e !== null)
    : [];

  if (!title || !rules || exercises.length !== EXERCISES_PER_LESSON) {
    throw new LlmError("The AI returned an incomplete lesson. Try again.", 502);
  }

  return {
    id: `gen-lesson-${unit.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    unit: unit.id,
    title,
    rules,
    exercises,
  };
}

export async function POST(request: NextRequest) {
  const auth = await getAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { unit?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const unit = unitById(typeof body.unit === "string" ? body.unit : null);
  if (!unit) {
    return Response.json({ error: "Unknown unit." }, { status: 400 });
  }
  if (unit.grammar.length === 0) {
    return Response.json({ error: "This unit has no grammar topics yet." }, { status: 400 });
  }

  const topic = unit.grammar[Math.floor(Math.random() * unit.grammar.length)];

  try {
    const quota = await consumeQuota(auth.user.id);
    if (!quota.allowed) return quotaExceededResponse();

    const raw = await complete(
      [
        { role: "system", content: systemPrompt(unit, topic) },
        { role: "user", content: "Write the lesson now." },
      ],
      { maxTokens: 8000, temperature: 0.7, json: true },
    );
    return Response.json({ lesson: parseLesson(raw, unit) });
  } catch (e) {
    if (e instanceof LlmError) {
      return Response.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}
