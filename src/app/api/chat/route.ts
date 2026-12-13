import { NextResponse, type NextRequest } from "next/server";
import { unitById } from "@/content/units";
import type { Unit } from "@/content/types";
import { isLocale, type Locale } from "@/i18n/locales";
import { complete, LlmError } from "@/lib/llm";
import { getAuth } from "@/lib/auth";
import { consumeQuota, quotaExceededResponse } from "@/lib/server/ai-quota";

type Role = "user" | "assistant";
type Message = { role: Role; content: string };

const MAX_MESSAGES = 12;
const MAX_CHARS = 2000;
// Corrections repeat the learner's whole text and add notes, so they need a
// much larger budget than the short 2-4 sentence chat replies.
const MAX_TOKENS: Record<"correct" | "chat", number> = {
  correct: 3000,
  chat: 600,
};

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  es: "Spanish",
  nl: "Dutch",
};

const CORRECTION_LABELS: Record<Locale, { corrected: string; notes: string }> = {
  en: { corrected: "Corrected", notes: "Notes" },
  es: { corrected: "Corregido", notes: "Notas" },
  nl: { corrected: "Gecorrigeerd", notes: "Opmerkingen" },
};

function levelLine(unit: Unit | undefined): string {
  const base = "The learner is an adult learning Dutch as a second language.";
  if (!unit) return base;
  const grammar = unit.grammar.length > 0 ? ` Grammar in this unit: ${unit.grammar.join(", ")}.` : "";
  return `${base} The learner is working at CEFR level ${unit.level}. The current unit is "${unit.title.en}".${grammar} Prefer vocabulary and grammar from this unit.`;
}

function systemPrompt(mode: "correct" | "chat", locale: Locale, unit: Unit | undefined): string {
  const language = LANGUAGE_NAMES[locale];
  const level = levelLine(unit);
  if (mode === "correct") {
    const labels = CORRECTION_LABELS[locale];
    return [
      "You are a Dutch teacher.",
      level,
      `The learner's Dutch text follows. Reply in ${language} using exactly this format:`,
      `${labels.corrected}: <the corrected Dutch text, or 'Already correct.'>`,
      `${labels.notes}:`,
      "- up to 5 short bullet points explaining the main mistakes",
      "Keep it concise. Your corrections are suggestions.",
    ].join("\n");
  }
  return [
    "You are a friendly Dutch conversation partner.",
    level,
    "Reply in Dutch with clear sentences. Keep replies to 2-4 sentences and end with one follow-up question.",
    `If the learner makes a clear mistake, add one line starting with 'Tip:' in ${language} after your reply.`,
    `Never write anything else in ${language}; the only ${language} text is the Tip line.`,
  ].join("\n");
}

export async function POST(request: NextRequest) {
  const auth = await getAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { mode?: unknown; messages?: unknown; locale?: unknown; unit?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (body.mode !== "correct" && body.mode !== "chat") {
    return Response.json({ error: "Unknown mode." }, { status: 400 });
  }
  const locale: Locale = isLocale(body.locale) ? body.locale : "en";
  const unit = unitById(typeof body.unit === "string" ? body.unit : null);
  const system = systemPrompt(body.mode, locale, unit);

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return Response.json({ error: "No messages." }, { status: 400 });
  }

  const messages: Message[] = [];
  for (const m of body.messages.slice(-MAX_MESSAGES)) {
    const role = (m as Message)?.role;
    const content = (m as Message)?.content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") {
      return Response.json({ error: "Invalid message." }, { status: 400 });
    }
    if (content.length > MAX_CHARS) {
      return Response.json({ error: "Message too long." }, { status: 413 });
    }
    messages.push({ role, content });
  }

  try {
    const quota = await consumeQuota(auth.user.id);
    if (!quota.allowed) return quotaExceededResponse();

    const reply = await complete([{ role: "system", content: system }, ...messages], {
      maxTokens: MAX_TOKENS[body.mode],
      temperature: 0.4,
    });
    return Response.json({ reply });
  } catch (e) {
    if (e instanceof LlmError) {
      return Response.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}
