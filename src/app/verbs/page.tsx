"use client";

import { useEffect, useState } from "react";
import { verbs, type Verb } from "@/content/verbs";
import type { CustomList } from "@/content/custom-list";
import { loadCustomList, loadCustomLists, logActivity } from "@/lib/db";
import { useListPreference } from "@/lib/course-preference";
import { scheduleSync } from "@/lib/sync";
import { useI18n } from "@/i18n/provider";

const VERBS_PER_SET = 8;

type Answer = { past: string; pastPlural: string; aux: "heeft" | "is" | ""; participle: string };

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const emptyAnswer: Answer = { past: "", pastPlural: "", aux: "", participle: "" };

function normalize(s: string): string {
  return s.trim().toLowerCase();
}

function auxWord(aux: "hebben" | "zijn"): "heeft" | "is" {
  return aux === "hebben" ? "heeft" : "is";
}

function accepts(forms: string[], value: string): boolean {
  return forms.some((f) => normalize(f) === normalize(value));
}

function isCorrect(verb: Verb, answer: Answer): boolean {
  const validAux = verb.aux.map(auxWord);
  return (
    accepts(verb.past, answer.past) &&
    accepts(verb.pastPlural, answer.pastPlural) &&
    accepts([verb.participle], answer.participle) &&
    validAux.includes(answer.aux as "heeft" | "is")
  );
}

function correctPerfectum(verb: Verb): string {
  return verb.aux.map((a) => `${auxWord(a)} ${verb.participle}`).join(" / ");
}

export default function VerbsPage() {
  const { locale, t } = useI18n();
  const [listId, setListId] = useListPreference("verbs");
  const [lists, setLists] = useState<CustomList[]>([]);
  const [custom, setCustom] = useState<CustomList | null>(null);
  const [set, setSet] = useState<Verb[] | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [finished, setFinished] = useState(false);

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
    setSet(shuffle(pool).slice(0, VERBS_PER_SET));
    setAnswers([]);
    setFinished(false);
  }

  function update(i: number, patch: Partial<Answer>) {
    setAnswers((prev) => {
      const next = [...prev];
      next[i] = { ...(next[i] ?? emptyAnswer), ...patch };
      return next;
    });
  }

  async function check() {
    setFinished(true);
    await logActivity();
    scheduleSync();
  }

  if (!set) {
    return (
      <div className="stack stack-4">
        <h1 className="title">{t("verbs.title")}</h1>
        <p className="muted">{t("verbs.intro")}</p>

        <label className="stack stack-2">
          <span className="hint">{t("lists.practiceFrom")}</span>
          <select
            value={listId}
            onChange={(e) => {
              setListId(e.target.value);
              setSet(null);
            }}
            className="field"
          >
            <option value="builtin">{t("lists.builtinVerbs")}</option>
            {lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name} ({list.items.length})
              </option>
            ))}
          </select>
        </label>
        {custom && <p className="notice muted">{t("lists.customWarning")}</p>}

        <button onClick={start} className="btn-primary" disabled={pool.length === 0}>
          {t("quiz.start")}
        </button>
      </div>
    );
  }

  const score = set.filter((v, i) => answers[i] && isCorrect(v, answers[i])).length;
  const complete = set.every((_, i) => {
    const a = answers[i];
    return a && a.past && a.pastPlural && a.aux && a.participle;
  });

  return (
    <div className="stack stack-6">
      <h1 className="title">{t("verbs.title")}</h1>
      <p className="muted">{custom ? custom.name : t("verbs.intro")}</p>

      <div className="table-wrap">
        <table className="data-table">
          <thead className="muted">
            <tr>
              <th rowSpan={2}>
                {t("verbs.infinitive")}
              </th>
              <th colSpan={2}>
                {t("verbs.imperfectum")}
              </th>
              <th colSpan={2}>
                {t("verbs.perfectum")}
              </th>
            </tr>
            <tr className="caption">
              <th>{t("verbs.singular")}</th>
              <th>{t("verbs.plural")}</th>
              <th>{t("verbs.aux")}</th>
              <th>{t("verbs.participle")}</th>
            </tr>
          </thead>
          <tbody>
            {set.map((verb, i) => {
              const answer = answers[i] ?? emptyAnswer;
              const ok = finished && isCorrect(verb, answer);
              const cell = finished ? (ok ? "is-correct" : "is-wrong") : "";
              const gloss = locale === "nl" ? null : verb.gloss[locale];
              return (
                <tr key={verb.infinitive}>
                  <td>
                    <div className="heading" lang="nl">
                      {verb.infinitive}
                    </div>
                    {gloss && <div className="caption">{gloss}</div>}
                  </td>
                  <td>
                    <input
                      aria-label={`${verb.infinitive} ${t("verbs.singular")}`}
                      value={answer.past}
                      disabled={finished}
                      onChange={(e) => update(i, { past: e.target.value })}
                      className={`field field-narrow ${cell}`}
                    />
                    {finished && !accepts(verb.past, answer.past) && (
                      <div className="hint-error" lang="nl">
                        {verb.past.join(" / ")}
                      </div>
                    )}
                  </td>
                  <td>
                    <input
                      aria-label={`${verb.infinitive} ${t("verbs.plural")}`}
                      value={answer.pastPlural}
                      disabled={finished}
                      onChange={(e) => update(i, { pastPlural: e.target.value })}
                      className={`field field-narrow ${cell}`}
                    />
                    {finished && !accepts(verb.pastPlural, answer.pastPlural) && (
                      <div className="hint-error" lang="nl">
                        {verb.pastPlural.join(" / ")}
                      </div>
                    )}
                  </td>
                  <td>
                    <select
                      aria-label={`${verb.infinitive} ${t("verbs.aux")}`}
                      value={answer.aux}
                      disabled={finished}
                      onChange={(e) => update(i, { aux: e.target.value as Answer["aux"] })}
                      className={`field ${cell}`}
                    >
                      <option value="" />
                      <option value="heeft">heeft</option>
                      <option value="is">is</option>
                    </select>
                  </td>
                  <td>
                    <input
                      aria-label={`${verb.infinitive} ${t("verbs.participle")}`}
                      value={answer.participle}
                      disabled={finished}
                      onChange={(e) => update(i, { participle: e.target.value })}
                      className={`field field-medium ${cell}`}
                    />
                    {finished && !ok && (
                      <div className="hint-error">
                        {t("verbs.answerLabel")} <span lang="nl">{correctPerfectum(verb)}</span>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {!finished && (
        <button onClick={check} disabled={!complete} className="btn-primary">
          {t("verbs.check")}
        </button>
      )}

      {finished && (
        <div className="row-gap">
          <p className="heading">{t("verbs.score", { score, total: set.length })}</p>
          <button onClick={start} className="btn">
            {t("verbs.new")}
          </button>
        </div>
      )}
    </div>
  );
}
