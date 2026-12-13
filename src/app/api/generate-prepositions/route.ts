import { NextResponse, type NextRequest } from "next/server";
import { prepositions } from "@/content/prepositions";
import { unitById } from "@/content/units";
import type { Unit } from "@/content/types";
import { complete, LlmError, parseJsonReply } from "@/lib/llm";
import { getAuth } from "@/lib/auth";
import { consumeQuota, quotaExceededResponse } from "@/lib/server/ai-quota";

const MAX_TEXT = 300;
const MAX_PREPOSITION = 40;
const MIN_SENTENCES = 3;
const MAX_SENTENCES = 12;

export type GeneratedSentence = { combination: string; prompt: string; answer: string };

function isText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

function toSentence(item: unknown): GeneratedSentence | null {
  if (typeof item !== "object" || item === null) return null;
  const { combination, prompt, answer } = item as Record<string, unknown>;
  if (!isText(combination, MAX_TEXT) || !isText(prompt, MAX_TEXT) || !isText(answer, MAX_PREPOSITION)) {
    return null;
  }
  return {
    combination: combination.trim(),
    prompt: prompt.trim(),
    answer: answer.trim().toLowerCase(),
  };
}

function systemPrompt(unit: Unit): string {
  const list = prepositions
    .map((p) => `- ${p.combination} (valid prepositions: ${p.prepositions.join(" / ")})`)
    .join("\n");
  return [
    "You write Dutch fill-in-the-blank sentences to practise prepositions in fixed verb combinations.",
    `The learner is working at CEFR level ${unit.level}.`,
    "Write original sentences. Do not reproduce exercises or text from any textbook.",
    "Here is the list of combinations you must use:",
    list,
    "Write 8 sentences. Each sentence is one Dutch sentence with a blank (___) exactly where a preposition of one of these combinations belongs.",
    `Every sentence must be natural, at ${unit.level} level, and use one of the valid prepositions of the combination it practises.`,
    "Vary the combinations and the contexts. Do not repeat the same combination twice.",
    "Reply with only a JSON object, no markdown, in this shape:",
    '{"sentences":[{"combination":"benieuwd zijn naar","prompt":"Ik ben benieuwd ___ het antwoord.","answer":"naar"}]}',
  ].join("\n");
}

function parseSentences(raw: string): GeneratedSentence[] {
  const data = parseJsonReply(raw);
  const record = (data ?? {}) as Record<string, unknown>;
  const items = Array.isArray(record.sentences) ? record.sentences : [];
  const sentences = items.map(toSentence).filter((s): s is GeneratedSentence => s !== null);

  // Keep only sentences whose combination is known and whose answer is a valid preposition for it.
  const valid = sentences.filter((s) => {
    const combo = prepositions.find((p) => p.combination === s.combination);
    return combo !== undefined && combo.prepositions.includes(s.answer);
  });

  if (valid.length < MIN_SENTENCES) {
    throw new LlmError("The AI returned too few valid sentences. Try again.", 502);
  }

  return valid.slice(0, MAX_SENTENCES);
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

  try {
    const quota = await consumeQuota(auth.user.id);
    if (!quota.allowed) return quotaExceededResponse();

    const raw = await complete(
      [
        { role: "system", content: systemPrompt(unit) },
        { role: "user", content: "Write the sentences now." },
      ],
      { maxTokens: 4000, temperature: 0.8, json: true },
    );
    return Response.json({ sentences: parseSentences(raw) });
  } catch (e) {
    if (e instanceof LlmError) {
      return Response.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}