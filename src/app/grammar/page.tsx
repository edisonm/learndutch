"use client";

import { useEffect, useState } from "react";
import { unitById } from "@/content/units";
import { lessons, type Lesson } from "@/content/grammar";
import {
  getDb,
  loadGeneratedLessons,
  loadLessonProgress,
  logActivity,
  type LessonProgress,
} from "@/lib/db";
import { generateLesson } from "@/lib/ai";
import { scheduleSync } from "@/lib/sync";
import { useCoursePreference } from "@/lib/course-preference";
import { CourseSelect } from "@/components/course-select";
import { SpeakButton } from "@/components/speak-button";
import { pickText } from "@/i18n/locales";
import { useI18n } from "@/i18n/provider";
import { AiGate } from "@/components/ai-gate";
import { useAiAccess } from "@/lib/ai-settings";

export default function GrammarPage() {
  const { locale, t } = useI18n();
  const access = useAiAccess();
  const [unit] = useCoursePreference();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [generated, setGenerated] = useState<Lesson[]>([]);
  const [progress, setProgress] = useState<Record<string, LessonProgress>>({});
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lesson) return;
    Promise.all([loadGeneratedLessons(unit), loadLessonProgress()]).then(([gen, prog]) => {
      setGenerated(gen);
      setProgress(prog);
    });
  }, [unit, lesson]);

  const current = unitById(unit);
  const available = [...lessons.filter((l) => l.unit === unit), ...generated];
  const completed = available.filter((l) => progress[l.id]).length;

  async function generate() {
    if (!access.enabled) return;
    setGenerating(true);
    setError(null);
    try {
      const created = await generateLesson(unit);
      await getDb().generatedLessons.put(created);
      setGenerated(await loadGeneratedLessons(unit));
      scheduleSync();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setGenerating(false);
    }
  }

  if (!lesson) {
    return (
      <div className="stack stack-4">
        <div className="row">
          <h1 className="title">{t("nav.grammar")}</h1>
          <CourseSelect />
        </div>

        {available.length > 0 && (
          <p className="hint">{t("grammar.progress", { done: completed, total: available.length })}</p>
        )}

        <div className="grid-2">
          {available.map((l) => {
            const done = progress[l.id];
            return (
              <button key={l.id} onClick={() => setLesson(l)} className="tile">
                <div className="row-top">
                  <div className="heading">{l.title[locale]}</div>
                  {done && <span className="done-mark" title={t("grammar.completedLabel")}>✓</span>}
                </div>
                <div className="hint">
                  {t("grammar.exercises", { count: l.exercises.length })}
                  {" · "}
                  {done
                    ? t("grammar.completed", { score: done.score, total: done.total })
                    : t("grammar.notStarted")}
                </div>
              </button>
            );
          })}
        </div>

        <div className="stack stack-3">
          <AiGate />
          <button
            onClick={generate}
            disabled={generating || !access.enabled || (current?.grammar.length ?? 0) === 0}
            className="btn"
          >
            {generating ? t("grammar.generating") : t("grammar.generate")}
          </button>
          {current && current.grammar.length === 0 && <p className="hint">{t("grammar.noTopics")}</p>}
          {error && <p className="alert">{error}</p>}
        </div>
      </div>
    );
  }

  return <LessonView lesson={lesson} onExit={() => setLesson(null)} />;
}

async function saveLessonProgress(lesson: Lesson, answers: (number | null)[]) {
  const score = lesson.exercises.filter((ex, idx) => answers[idx] === ex.answer).length;
  await getDb().lessonProgress.put({
    id: lesson.id,
    score,
    total: lesson.exercises.length,
    completedAt: Date.now(),
  });
  scheduleSync();
}

function completePrompt(prompt: string, correct: string): string {
  return prompt.includes("___") ? prompt.replace("___", () => correct) : correct;
}

function LessonView({ lesson, onExit }: { lesson: Lesson; onExit: () => void }) {
  const { locale, t } = useI18n();
  const [answers, setAnswers] = useState<(number | null)[]>(lesson.exercises.map(() => null));

  async function choose(i: number, option: number) {
    if (answers[i] !== null) return;
    const next = answers.map((v, idx) => (idx === i ? option : v));
    setAnswers(next);
    await logActivity();
    scheduleSync();
    if (next.every((v) => v !== null)) await saveLessonProgress(lesson, next);
  }

  return (
    <div className="stack stack-6">
      <div className="row">
        <h1 className="title">{lesson.title[locale]}</h1>
        <button onClick={onExit} className="btn-text">
          {t("grammar.backToLessons")}
        </button>
      </div>

      <ul className="card card-lg rules muted">
        {lesson.rules[locale].map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>

      <ol className="stack stack-4">
        {lesson.exercises.map((ex, i) => {
          const picked = answers[i];
          const promptText = pickText(ex.prompt, locale);
          const completed =
            picked !== null && picked === ex.answer
              ? completePrompt(promptText, ex.options[ex.answer])
              : null;
          return (
            <li key={i} className="card">
              {completed ? (
                <div className="prompt completed-sentence">
                  <span lang="nl">{completed}</span> <SpeakButton text={completed} />
                </div>
              ) : (
                <div className="prompt" lang={typeof ex.prompt === "string" ? "nl" : undefined}>
                  {promptText}
                </div>
              )}
              <div className="choices">
                {ex.options.map((opt, o) => {
                  const isAnswer = o === ex.answer;
                  const color =
                    picked === null
                      ? ""
                      : isAnswer
                        ? "is-correct"
                        : picked === o
                          ? "is-wrong"
                          : "is-dim";
                  return (
                    <button key={opt} onClick={() => choose(i, o)} className={`choice ${color}`} lang="nl">
                      {opt}
                    </button>
                  );
                })}
              </div>
              {picked !== null && <div className="explain">{ex.explanation[locale]}</div>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
