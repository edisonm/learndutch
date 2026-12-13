import { NextResponse, type NextRequest } from "next/server";
import { unitById } from "@/content/units";
import type { Unit, UnitId } from "@/content/types";
import type { VocabCard } from "@/content/vocab";
import { complete, LlmError, parseJsonReply } from "@/lib/llm";
import { getAuth } from "@/lib/auth";
import { consumeQuota, quotaExceededResponse } from "@/lib/server/ai-quota";

const MAX_COUNT = 20;
const MAX_AVOID = 500;
const MAX_WORD_CHARS = 80;
const MAX_GLOSS_CHARS = 200;
const MAX_EXAMPLE_CHARS = 300;

function normalize(word: string): string {
  return word.trim().toLowerCase();
}

function systemPrompt(unit: Unit, count: number, avoid: string[]): string {
  const grammar = unit.grammar.length > 0 ? unit.grammar.join(", ") : "none";
  return [
    "You create Dutch vocabulary flashcards for an adult learner.",
    `The learner is working at CEFR level ${unit.level}.`,
    `The current unit is "${unit.title.en}". Grammar topics in this unit: ${grammar}.`,
    `Choose ${count} useful Dutch words or short fixed phrases on this theme, at ${unit.level} level.`,
    "For nouns, include the article (de or het).",
    `Do not use any of these words: ${avoid.join(", ") || "(none)"}.`,
    "Write original example sentences. Do not reproduce text from any textbook.",
    "Reply with only a JSON object, no markdown, in this shape:",
    '{"cards":[{"nl":"het brood","gloss":{"en":"bread","es":"pan","nl":"voedsel van gebakken deeg"},"example":"Ik koop brood bij de bakker."}]}',
    "gloss.nl is a short, simple Dutch explanation. example is one short Dutch sentence that uses the word.",
  ].join("\n");
}

function isText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

function toCard(item: unknown, deck: UnitId): VocabCard | null {
  if (typeof item !== "object" || item === null) return null;
  const { nl, gloss, example } = item as { nl?: unknown; gloss?: unknown; example?: unknown };
  if (!isText(nl, MAX_WORD_CHARS) || typeof gloss !== "object" || gloss === null) return null;
  const { en, es, nl: glossNl } = gloss as Record<string, unknown>;
  if (!isText(en, MAX_GLOSS_CHARS) || !isText(es, MAX_GLOSS_CHARS) || !isText(glossNl, MAX_GLOSS_CHARS)) {
    return null;
  }
  const slug = normalize(nl)
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) return null;

  const card: VocabCard = {
    id: `gen-${deck}-${slug}`,
    deck,
    nl: nl.trim(),
    gloss: { en: en.trim(), es: es.trim(), nl: glossNl.trim() },
    source: "ai",
  };
  if (isText(example, MAX_EXAMPLE_CHARS)) card.example = example.trim();
  return card;
}

function parseCards(raw: string, deck: UnitId, count: number, avoid: Set<string>): VocabCard[] {
  const data = parseJsonReply(raw);
  const list = (data as { cards?: unknown } | null)?.cards;
  if (!Array.isArray(list)) {
    throw new LlmError("The AI returned no cards. Try again.", 502);
  }

  const seen = new Set(avoid);
  const cards: VocabCard[] = [];
  for (const item of list) {
    if (cards.length >= count) break;
    const card = toCard(item, deck);
    if (!card) continue;
    const key = normalize(card.nl);
    if (seen.has(key)) continue;
    seen.add(key);
    cards.push(card);
  }

  if (cards.length === 0) {
    throw new LlmError("The AI returned no usable cards. Try again.", 502);
  }
  return cards;
}

export async function POST(request: NextRequest) {
  const auth = await getAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { unit?: unknown; count?: unknown; avoid?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const unit = unitById(typeof body.unit === "string" ? body.unit : null);
  if (!unit) {
    return Response.json({ error: "Unknown unit." }, { status: 400 });
  }
  if (typeof body.count !== "number" || !Number.isInteger(body.count) || body.count < 1 || body.count > MAX_COUNT) {
    return Response.json({ error: `Count must be between 1 and ${MAX_COUNT}.` }, { status: 400 });
  }
  const count = body.count;
  const avoid = Array.isArray(body.avoid)
    ? body.avoid
        .filter((w): w is string => typeof w === "string" && w.length <= MAX_WORD_CHARS)
        .slice(0, MAX_AVOID)
        .map(normalize)
    : [];

  try {
    const quota = await consumeQuota(auth.user.id);
    if (!quota.allowed) return quotaExceededResponse();

    const raw = await complete(
      [
        { role: "system", content: systemPrompt(unit, count, avoid) },
        { role: "user", content: "Generate the cards now." },
      ],
      { maxTokens: 6000, temperature: 0.7, json: true },
    );
    const cards = parseCards(raw, unit.id, count, new Set(avoid));
    return Response.json({ cards });
  } catch (e) {
    if (e instanceof LlmError) {
      return Response.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}
