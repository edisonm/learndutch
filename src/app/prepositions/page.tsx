"use client";

import { useEffect, useState } from "react";
import { prepositions, type PrepositionCombination } from "@/content/prepositions";
import type { CustomList } from "@/content/custom-list";
import { loadCustomList, loadCustomLists, logActivity } from "@/lib/db";
import { useCoursePreference, useListPreference } from "@/lib/course-preference";
import { scheduleSync } from "@/lib/sync";
import { generatePrepositionSentences } from "@/lib/ai";
import { useI18n } from "@/i18n/provider";
import { AiGate } from "@/components/ai-gate";
import { useAiAccess } from "@/lib/ai-settings";

const PER_ROUND = 10;

type RoundSentence = {
  combination: string;
  prompt: string;
  accepted: string[];
  /** Optional translation of the completed sentence (static sentences only; en/es only). */
  translation?: { en: string; es: string };
};

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function normalize(s: string): string {
  return s.trim().toLowerCase();
}

function completePrompt(prompt: string, answer: string): string {
  return prompt.replace("___", () => answer);
}

function staticPool(items: PrepositionCombination[]): RoundSentence[] {
  return items.flatMap((p) =>
    p.sentences.map(
      (s): RoundSentence => ({
        combination: p.combination,
        prompt: s.prompt,
        accepted: s.accepted,
        translation: s.translation,
      }),
    ),
  );
}

export default function PrepositionsPage() {
  const { t, locale } = useI18n();
  const access = useAiAccess();
  const [unit] = useCoursePreference();
  const [listId, setListId] = useListPreference("prepositions");
  const [lists, setLists] = useState<CustomList[]>([]);
  const [custom, setCustom] = useState<CustomList | null>(null);
  const [round, setRound] = useState<RoundSentence[] | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [generated, setGenerated] = useState<RoundSentence[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCustomLists("prepositions").then(setLists);
  }, [listId]);

  useEffect(() => {
    let cancelled = false;
    loadCustomList(listId).then((list) => {
      if (cancelled) return;
      const valid = list?.kind === "prepositions" ? list : null;
      setCustom(valid);
      if (!valid && listId !== "builtin") setListId("builtin");
    });
    return () => {
      cancelled = true;
    };
  }, [listId, setListId]);

  const items = custom ? (custom.items as PrepositionCombination[]) : prepositions;

  function start(pool: RoundSentence[]) {
    const next = shuffle(pool).slice(0, PER_ROUND);
    setRound(next);
    setAnswers(next.map(() => ""));
    setFinished(false);
  }

  async function generate() {
    if (!access.enabled) return;
    setGenerating(true);
    setError(null);
    try {
      const raw = await generatePrepositionSentences(unit);
      const pool: RoundSentence[] = raw.map((s) => {
        const combo = prepositions.find((p) => p.combination === s.combination);
        return {
          combination: s.combination,
          prompt: s.prompt,
          accepted: combo ? combo.prepositions : [s.answer],
        };
      });
      setGenerated(pool);
      start(pool);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setGenerating(false);
    }
  }

  async function check() {
    setFinished(true);
    await logActivity();
    scheduleSync();
  }

  function update(i: number, value: string) {
    setAnswers((prev) => {
      const next = [...prev];
      next[i] = value;
      return next;
    });
  }

  if (!round) {
    return (
      <div className="stack stack-4">
        <h1 className="title">{t("prepositions.title")}</h1>
        <p className="muted">{t("prepositions.intro")}</p>

        <label className="stack stack-2">
          <span className="hint">{t("lists.practiceFrom")}</span>
          <select
            value={listId}
            onChange={(e) => {
              setListId(e.target.value);
              setRound(null);
              setGenerated(null);
            }}
            className="field"
          >
            <option value="builtin">{t("lists.builtinPrepositions")}</option>
            {lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name} ({list.items.length})
              </option>
            ))}
          </select>
        </label>
        {custom && <p className="notice muted">{t("lists.customWarning")}</p>}

        <div className="row-gap">
          <button onClick={() => start(staticPool(items))} className="btn-primary" disabled={items.length === 0}>
            {t("prepositions.start")}
          </button>
          <button onClick={generate} disabled={generating || !access.enabled || custom !== null} className="btn">
            {generating ? t("prepositions.generating") : t("prepositions.generate")}
          </button>
        </div>
        <AiGate />
        {custom && <p className="hint">{t("lists.aiDisabled")}</p>}
        {error && <p className="alert">{error}</p>}
      </div>
    );
  }

  const score = round.filter(
    (s, i) => s.accepted.includes(normalize(answers[i] ?? "")),
  ).length;
  const complete = round.every((_, i) => (answers[i] ?? "").trim().length > 0);

  return (
    <div className="stack stack-6">
      <h1 className="title">{t("prepositions.title")}</h1>

      <ol className="stack stack-4">
        {round.map((s, i) => {
          const value = answers[i] ?? "";
          const ok = finished && s.accepted.includes(normalize(value));
          const cell = finished ? (ok ? "is-correct" : "is-wrong") : "";
          const completed =
            finished && ok
              ? completePrompt(
                  s.prompt,
                  s.accepted.find((a) => a === normalize(value)) ?? value.trim(),
                )
              : null;
          return (
            <li key={i} className="card">
              <div className="prompt" lang="nl">
                {completed ?? s.prompt}
              </div>
              <input
                aria-label={completed ?? s.prompt}
                value={value}
                disabled={finished}
                onChange={(e) => update(i, e.target.value)}
                className={`field field-narrow ${cell}`}
              />
              {finished && !ok && (
                <div className="hint-error">
                  {t("prepositions.answerLabel")} <span lang="nl">{s.accepted.join(" / ")}</span>
                </div>
              )}
              {finished && s.translation && locale !== "nl" && (
                <div className="muted">
                  {t("prepositions.translation")} {s.translation[locale]}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {!finished && (
        <button onClick={check} disabled={!complete} className="btn-primary">
          {t("prepositions.check")}
        </button>
      )}

      {finished && (
        <div className="row-gap">
          <p className="heading">{t("prepositions.score", { score, total: round.length })}</p>
          <button onClick={() => start(generated ?? staticPool(items))} className="btn">
            {t("prepositions.new")}
          </button>
        </div>
      )}
    </div>
  );
}