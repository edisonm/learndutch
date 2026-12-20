"use client";

import { useEffect, useState } from "react";
import { prepositions, type PrepositionCombination } from "@/content/prepositions";
import type { CustomList } from "@/content/custom-list";
import { loadCustomList, loadCustomLists, logActivity } from "@/lib/db";
import { useCoursePreference, useListPreference } from "@/lib/course-preference";
import { scheduleSync } from "@/lib/sync";
import { generatePrepositionSentences } from "@/lib/ai";
import {
  buildGeneratedPool,
  buildPrepositionPool,
  canonicalAnswer,
  completePrompt,
  correctAnswer,
  createRound,
  type PrepositionExercise,
} from "@/lib/preposition-quiz";
import { useI18n } from "@/i18n/provider";
import { AiGate } from "@/components/ai-gate";
import { SpeakButton } from "@/components/speak-button";
import { useAiAccess } from "@/lib/ai-settings";

const PER_ROUND = 10;

export default function PrepositionsPage() {
  const { t } = useI18n();
  const access = useAiAccess();
  const [unit] = useCoursePreference();
  const [listId, setListId] = useListPreference("prepositions");
  const [lists, setLists] = useState<CustomList[]>([]);
  const [custom, setCustom] = useState<CustomList | null>(null);
  const [round, setRound] = useState<PrepositionExercise[] | null>(null);
  const [roundId, setRoundId] = useState(0);
  const [generated, setGenerated] = useState<PrepositionExercise[] | null>(null);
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

  function start(pool: PrepositionExercise[]) {
    setRound(createRound(pool, PER_ROUND));
    setRoundId((id) => id + 1);
  }

  async function generate() {
    if (!access.enabled || custom) return;
    setGenerating(true);
    setError(null);
    try {
      const raw = await generatePrepositionSentences(unit);
      if (raw.length === 0) throw new Error(t("common.error"));
      const pool = buildGeneratedPool(raw);
      setGenerated(pool);
      start(pool);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setGenerating(false);
    }
  }

  if (!round) {
    return (
      <div className="stack stack-4">
        <div className="row">
          <h1 className="title">{t("nav.prepositions")}</h1>
          <select
            value={listId}
            onChange={(e) => {
              setListId(e.target.value);
              setCustom(null);
              setGenerated(null);
              setError(null);
            }}
            className="field small"
            aria-label={t("lists.practiceFrom")}
          >
            <option value="builtin">{t("lists.builtinPrepositions")}</option>
            {lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name} ({list.items.length})
              </option>
            ))}
          </select>
        </div>

        <p className="muted">{t("prepositions.intro")}</p>
        {custom && <p className="notice muted">{t("lists.customWarning")}</p>}

        <div className="row-gap">
          <button
            onClick={() => start(buildPrepositionPool(items))}
            className="btn-primary"
            disabled={items.length === 0}
          >
            {t("prepositions.start")}
          </button>
          <button
            onClick={generate}
            disabled={generating || !access.enabled || custom !== null}
            className="btn"
          >
            {generating ? t("prepositions.generating") : t("prepositions.generate")}
          </button>
        </div>
        <AiGate />
        {custom && <p className="hint">{t("lists.aiDisabled")}</p>}
        {error && <p className="alert">{error}</p>}
      </div>
    );
  }

  return (
    <QuizView
      key={roundId}
      round={round}
      onBack={() => {
        setRound(null);
        setGenerated(null);
      }}
      onNewSet={() => start(generated ?? buildPrepositionPool(items))}
    />
  );
}

function QuizView({
  round,
  onBack,
  onNewSet,
}: {
  round: PrepositionExercise[];
  onBack: () => void;
  onNewSet: () => void;
}) {
  const { locale, t } = useI18n();
  const [answers, setAnswers] = useState<string[]>(() => round.map(() => ""));
  const [checked, setChecked] = useState<boolean[]>(() => round.map(() => false));

  function update(index: number, value: string) {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  async function check(index: number) {
    if (checked[index] || !(answers[index] ?? "").trim()) return;
    const nextChecked = checked.map((value, idx) => (idx === index ? true : value));
    setChecked(nextChecked);
    if (nextChecked.every(Boolean)) {
      await logActivity();
      scheduleSync();
    }
  }

  const finished = checked.every(Boolean);
  const score = round.filter(
    (exercise, index) => correctAnswer(exercise, answers[index] ?? "") !== null,
  ).length;

  return (
    <div className="stack stack-6">
      <div className="row">
        <h1 className="title">{t("prepositions.title")}</h1>
        <button onClick={onBack} className="btn-text">
          {t("prepositions.back")}
        </button>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <tbody>
            {round.map((exercise, index) => {
              const value = answers[index] ?? "";
              const isChecked = checked[index];
              const isCorrect = isChecked && correctAnswer(exercise, value) !== null;
              const completed = isCorrect
                ? completePrompt(exercise.prompt, canonicalAnswer(exercise, value))
                : null;
              return (
                <tr key={index}>
                  <td>
                    {completed ? (
                      <div className="completed-sentence">
                        <span lang="nl">{completed}</span>{" "}
                        <SpeakButton text={completed} />
                      </div>
                    ) : (
                      <div className="prompt" lang="nl">
                        {exercise.prompt}
                      </div>
                    )}
                    {isChecked && !isCorrect && (
                      <div className="hint-error">
                        {t("prepositions.answerLabel")}{" "}
                        <span lang="nl">{exercise.accepted.join(" / ")}</span>
                      </div>
                    )}
                    {isChecked && locale !== "nl" && exercise.translation?.[locale] && (
                      <div className="explain">
                        {t("prepositions.translation")} {exercise.translation[locale]}
                      </div>
                    )}
                  </td>
                  <td>
                    <input
                      aria-label={exercise.prompt}
                      value={value}
                      disabled={isChecked}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      onChange={(e) => update(index, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void check(index);
                        }
                      }}
                      className={`field field-narrow ${
                        isChecked ? (isCorrect ? "is-correct" : "is-wrong") : ""
                      }`}
                    />
                  </td>
                  <td className="check-col">
                    {!isChecked && (
                      <button
                        type="button"
                        onClick={() => void check(index)}
                        disabled={!value.trim()}
                        className="btn btn-compact small"
                      >
                        {t("prepositions.checkAnswer")}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {finished && (
        <div className="row-gap">
          <p className="heading">{t("prepositions.score", { score, total: round.length })}</p>
          <button onClick={onNewSet} className="btn">
            {t("prepositions.new")}
          </button>
        </div>
      )}
    </div>
  );
}
