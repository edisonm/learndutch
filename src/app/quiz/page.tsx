"use client";

import { useState } from "react";
import { lessons, type Lesson } from "@/content/grammar";
import type { UnitId } from "@/content/types";
import { loadGeneratedLessons, loadVocab, logActivity, getDb } from "@/lib/db";
import { scheduleSync } from "@/lib/sync";
import { useCoursePreference } from "@/lib/course-preference";
import { CourseSelect } from "@/components/course-select";
import { type Locale, pickText } from "@/i18n/locales";
import { newId } from "@/lib/snapshot";
import { useI18n } from "@/i18n/provider";

type Question = {
  prompt: string;
  /** The prompt itself is a Dutch sentence (fill-in-the-blank) rather than a translated instruction. */
  dutchPrompt: boolean;
  options: string[];
  answer: number;
  explanation: string;
  /** Dutch headword shown before the explanation (vocabulary questions). */
  dutchWord?: string;
};

const WORDS_PER_QUIZ = 5;
const GRAMMAR_PER_QUIZ = 5;
const MIN_DISTRACTOR_POOL = 4;

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function buildQuiz(
  unit: UnitId,
  locale: Locale,
  t: ReturnType<typeof useI18n>["t"],
): Promise<Question[]> {
  const grammarLessons: Lesson[] = [...lessons.filter((l) => l.unit === unit), ...(await loadGeneratedLessons(unit))];
  const allWords = await loadVocab();
  const unitWords = allWords.filter((w) => w.deck === unit);
  const distractorPool = unitWords.length >= MIN_DISTRACTOR_POOL ? unitWords : allWords;

  const grammar = shuffle(grammarLessons.flatMap((l) => l.exercises)).slice(0, GRAMMAR_PER_QUIZ);
  const words = shuffle(unitWords).slice(0, WORDS_PER_QUIZ);

  const questions: Question[] = grammar.map((ex) => ({
    prompt: pickText(ex.prompt, locale),
    dutchPrompt: typeof ex.prompt === "string",
    options: ex.options,
    answer: ex.answer,
    explanation: ex.explanation[locale],
  }));
  for (const w of words) {
    const gloss = w.gloss[locale];
    const distractors = shuffle(distractorPool.filter((v) => v.nl !== w.nl))
      .slice(0, 3)
      .map((v) => v.nl);
    const options = shuffle([w.nl, ...distractors]);
    questions.push({
      prompt: t("quiz.translateQuestion", { gloss }),
      dutchPrompt: false,
      options,
      answer: options.indexOf(w.nl),
      explanation: t("quiz.wordMeansRest", { gloss }),
      dutchWord: w.nl,
    });
  }
  return shuffle(questions);
}

export default function QuizPage() {
  const { locale, t } = useI18n();
  const [unit] = useCoursePreference();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [picks, setPicks] = useState<(number | null)[]>([]);
  const [finished, setFinished] = useState(false);
  const [empty, setEmpty] = useState(false);

  async function start() {
    const q = await buildQuiz(unit, locale, t);
    setEmpty(q.length === 0);
    setQuestions(q.length === 0 ? null : q);
    setPicks(q.map(() => null));
    setFinished(false);
  }

  async function finish() {
    if (!questions) return;
    const score = questions.filter((q, i) => picks[i] === q.answer).length;
    await getDb().quizResults.add({ uid: newId(), at: Date.now(), score, total: questions.length });
    await logActivity();
    scheduleSync();
    setFinished(true);
  }

  if (!questions) {
    return (
      <div className="stack stack-4">
        <div className="row">
          <h1 className="title">{t("quiz.title")}</h1>
          <CourseSelect />
        </div>
        <p className="muted">{t("quiz.intro")}</p>
        {empty && <p className="notice muted">{t("quiz.noContent")}</p>}
        <button onClick={start} className="btn-primary">
          {t("quiz.start")}
        </button>
      </div>
    );
  }

  const score = questions.filter((q, i) => picks[i] === q.answer).length;
  const allAnswered = picks.every((p) => p !== null);

  return (
    <div className="stack stack-6">
      <h1 className="title">{t("quiz.title")}</h1>

      <ol className="stack stack-4">
        {questions.map((q, i) => {
          const picked = picks[i];
          return (
            <li key={i} className="card">
              <div className="prompt" lang={q.dutchPrompt ? "nl" : undefined}>
                {q.prompt}
              </div>
              <div className="choices">
                {q.options.map((opt, o) => {
                  let color = "";
                  if (picked !== null) {
                    if (finished && o === q.answer) color = "is-correct";
                    else if (finished && o === picked) color = "is-wrong";
                    else color = "is-dim";
                  }
                  return (
                    <button
                      key={opt}
                      disabled={finished || picked !== null}
                      onClick={() => setPicks((p) => p.map((v, idx) => (idx === i ? o : v)))}
                      className={`choice ${color}`}
                      lang="nl"
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {finished && (
                <div className="explain">
                  {q.dutchWord && (
                    <>
                      <span lang="nl">{q.dutchWord}</span>{" "}
                    </>
                  )}
                  {q.explanation}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {!finished && (
        <button disabled={!allAnswered} onClick={finish} className="btn-primary">
          {t("quiz.finish")}
        </button>
      )}

      {finished && (
        <div className="row-gap">
          <p className="heading">{t("quiz.score", { score, total: questions.length })}</p>
          <button onClick={start} className="btn">
            {t("quiz.new")}
          </button>
        </div>
      )}
    </div>
  );
}
