"use client";

import { useEffect, useState } from "react";
import { verbs, type Verb } from "@/content/verbs";
import type { CustomList } from "@/content/custom-list";
import { loadCustomList, loadCustomLists, logActivity } from "@/lib/db";
import { useListPreference } from "@/lib/course-preference";
import { scheduleSync } from "@/lib/sync";
import {
  auxWord,
  createVerbRound,
  emptyVerbAnswer,
  isAnswerComplete,
  isAuxCorrect,
  isParticipleCorrect,
  isPastCorrect,
  isPastPluralCorrect,
  isVerbCorrect,
  verbSummary,
  type VerbAnswer,
} from "@/lib/verb-quiz";
import { useI18n } from "@/i18n/provider";
import { SpeakButton } from "@/components/speak-button";

const VERBS_PER_SET = 8;

export default function VerbsPage() {
  const { t } = useI18n();
  const [listId, setListId] = useListPreference("verbs");
  const [lists, setLists] = useState<CustomList[]>([]);
  const [custom, setCustom] = useState<CustomList | null>(null);
  const [round, setRound] = useState<Verb[] | null>(null);
  const [roundId, setRoundId] = useState(0);

  useEffect(() => {
    loadCustomLists("verbs").then(setLists);
  }, [listId]);

  useEffect(() => {
    let cancelled = false;
    loadCustomList(listId).then((list) => {
      if (cancelled) return;
      const valid = list?.kind === "verbs" ? list : null;
      setCustom(valid);
      if (!valid && listId !== "builtin") setListId("builtin");
    });
    return () => {
      cancelled = true;
    };
  }, [listId, setListId]);

  const pool = custom ? (custom.items as Verb[]) : verbs;

  function start() {
    setRound(createVerbRound(pool, VERBS_PER_SET));
    setRoundId((id) => id + 1);
  }

  if (!round) {
    return (
      <div className="stack stack-4">
        <div className="row">
          <h1 className="title">{t("nav.verbs")}</h1>
          <select
            value={listId}
            onChange={(e) => {
              setListId(e.target.value);
              setCustom(null);
            }}
            className="field small"
            aria-label={t("lists.practiceFrom")}
          >
            <option value="builtin">{t("lists.builtinVerbs")}</option>
            {lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name} ({list.items.length})
              </option>
            ))}
          </select>
        </div>

        <p className="muted">{t("verbs.intro")}</p>
        {custom && <p className="notice muted">{t("lists.customWarning")}</p>}

        <div className="row-gap">
          <button onClick={start} className="btn-primary" disabled={pool.length === 0}>
            {t("verbs.start")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <QuizView
      key={roundId}
      round={round}
      onBack={() => setRound(null)}
      onNewSet={start}
    />
  );
}

function QuizView({
  round,
  onBack,
  onNewSet,
}: {
  round: Verb[];
  onBack: () => void;
  onNewSet: () => void;
}) {
  const { locale, t } = useI18n();
  const [answers, setAnswers] = useState<VerbAnswer[]>(() =>
    round.map(() => ({ ...emptyVerbAnswer })),
  );
  const [checked, setChecked] = useState<boolean[]>(() => round.map(() => false));

  function update(index: number, patch: Partial<VerbAnswer>) {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = { ...(next[index] ?? emptyVerbAnswer), ...patch };
      return next;
    });
  }

  async function check(index: number) {
    if (checked[index] || !isAnswerComplete(answers[index] ?? emptyVerbAnswer)) return;
    const nextChecked = checked.map((value, idx) => (idx === index ? true : value));
    setChecked(nextChecked);
    if (nextChecked.every(Boolean)) {
      await logActivity();
      scheduleSync();
    }
  }

  const finished = checked.every(Boolean);
  const score = round.filter(
    (verb, index) => isVerbCorrect(verb, answers[index] ?? emptyVerbAnswer),
  ).length;

  return (
    <div className="stack stack-6">
      <div className="row">
        <h1 className="title">{t("verbs.title")}</h1>
        <button onClick={onBack} className="btn-text">
          {t("verbs.back")}
        </button>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead className="muted">
            <tr>
              <th rowSpan={2}>{t("verbs.infinitive")}</th>
              <th colSpan={2}>{t("verbs.imperfectum")}</th>
              <th colSpan={2}>{t("verbs.perfectum")}</th>
              <th rowSpan={2} className="verb-check" />
            </tr>
            <tr className="caption">
              <th>{t("verbs.singular")}</th>
              <th>{t("verbs.plural")}</th>
              <th>{t("verbs.aux")}</th>
              <th>{t("verbs.participle")}</th>
            </tr>
          </thead>
          <tbody>
            {round.map((verb, index) => {
              const answer = answers[index] ?? emptyVerbAnswer;
              const isChecked = checked[index];
              const allCorrect = isChecked && isVerbCorrect(verb, answer);
              const pastCorrect = isChecked && isPastCorrect(verb, answer);
              const pastPluralCorrect = isChecked && isPastPluralCorrect(verb, answer);
              const auxCorrect = isChecked && isAuxCorrect(verb, answer);
              const participleCorrect = isChecked && isParticipleCorrect(verb, answer);
              const gloss = locale === "nl" ? null : verb.gloss[locale];
              const cell = (ok: boolean) =>
                isChecked ? (ok ? "is-correct" : "is-wrong") : "";

              return (
                <tr key={`${verb.infinitive}-${index}`}>
                  <td>
                    <div className="verb-name">
                      <span className="heading" lang="nl">
                        {verb.infinitive}
                      </span>
                      {allCorrect && <SpeakButton text={verbSummary(verb)} />}
                    </div>
                    {gloss && <div className="caption">{gloss}</div>}
                  </td>
                  <td>
                    <input
                      aria-label={`${verb.infinitive} ${t("verbs.imperfectum")} ${t("verbs.singular")}`}
                      value={answer.past}
                      disabled={isChecked}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      onChange={(e) => update(index, { past: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void check(index);
                        }
                      }}
                      className={`field field-narrow ${cell(pastCorrect)}`}
                    />
                    {isChecked && !pastCorrect && (
                      <div className="hint-error" lang="nl">
                        {verb.past.join(" / ")}
                      </div>
                    )}
                  </td>
                  <td>
                    <input
                      aria-label={`${verb.infinitive} ${t("verbs.imperfectum")} ${t("verbs.plural")}`}
                      value={answer.pastPlural}
                      disabled={isChecked}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      onChange={(e) => update(index, { pastPlural: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void check(index);
                        }
                      }}
                      className={`field field-narrow ${cell(pastPluralCorrect)}`}
                    />
                    {isChecked && !pastPluralCorrect && (
                      <div className="hint-error" lang="nl">
                        {verb.pastPlural.join(" / ")}
                      </div>
                    )}
                  </td>
                  <td>
                    <select
                      aria-label={`${verb.infinitive} ${t("verbs.perfectum")} ${t("verbs.aux")}`}
                      value={answer.aux}
                      disabled={isChecked}
                      onChange={(e) => update(index, { aux: e.target.value as VerbAnswer["aux"] })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void check(index);
                        }
                      }}
                      className={`field ${cell(auxCorrect)}`}
                    >
                      <option value="" />
                      <option value="heeft">heeft</option>
                      <option value="is">is</option>
                    </select>
                    {isChecked && !auxCorrect && (
                      <div className="hint-error" lang="nl">
                        {verb.aux.map(auxWord).join(" / ")}
                      </div>
                    )}
                  </td>
                  <td>
                    <input
                      aria-label={`${verb.infinitive} ${t("verbs.participle")}`}
                      value={answer.participle}
                      disabled={isChecked}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      onChange={(e) => update(index, { participle: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void check(index);
                        }
                      }}
                      className={`field field-medium ${cell(participleCorrect)}`}
                    />
                    {isChecked && !participleCorrect && (
                      <div className="hint-error" lang="nl">
                        {verb.participle}
                      </div>
                    )}
                  </td>
                  <td className="verb-check">
                    {!isChecked && (
                      <button
                        type="button"
                        onClick={() => void check(index)}
                        disabled={!isAnswerComplete(answer)}
                        aria-label={`${t("verbs.checkVerb")} ${verb.infinitive}`}
                        className="btn btn-compact small"
                      >
                        {t("verbs.checkVerb")}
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
          <p className="heading">{t("verbs.score", { score, total: round.length })}</p>
          <button onClick={onNewSet} className="btn">
            {t("verbs.new")}
          </button>
        </div>
      )}
    </div>
  );
}
