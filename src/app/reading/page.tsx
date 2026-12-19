"use client";

import { useEffect, useState } from "react";
import { unitById } from "@/content/units";
import {
  getDb,
  loadReadingProgress,
  loadReadings,
  logActivity,
  type Reading,
  type ReadingProgress,
} from "@/lib/db";
import { generateReading } from "@/lib/ai";
import { scheduleSync } from "@/lib/sync";
import { useCoursePreference } from "@/lib/course-preference";
import { CourseSelect } from "@/components/course-select";
import { SpeakButton } from "@/components/speak-button";
import { useI18n } from "@/i18n/provider";
import { AiGate } from "@/components/ai-gate";
import { useAiAccess } from "@/lib/ai-settings";

export default function ReadingPage() {
  const { locale, t } = useI18n();
  const access = useAiAccess();
  const [unit] = useCoursePreference();
  const [reading, setReading] = useState<Reading | null>(null);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [progress, setProgress] = useState<Record<string, ReadingProgress>>({});
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (reading) return;
    Promise.all([loadReadings(unit), loadReadingProgress()]).then(([list, prog]) => {
      setReadings(list);
      setProgress(prog);
    });
  }, [unit, reading]);

  const current = unitById(unit);

  async function generate() {
    if (!access.enabled) return;
    setGenerating(true);
    setError(null);
    try {
      const created = await generateReading(
        unit,
        readings.map((r) => r.title),
      );
      await getDb().readings.put(created);
      setReadings(await loadReadings(unit));
      scheduleSync();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setGenerating(false);
    }
  }

  if (!reading) {
    return (
      <div className="stack stack-4">
        <div className="row">
          <h1 className="title">{t("nav.reading")}</h1>
          <CourseSelect />
        </div>
        <p className="muted">{t("reading.intro")}</p>

        {readings.length > 0 && (
          <p className="hint">
            {t("reading.progress", {
              done: readings.filter((r) => progress[r.id]).length,
              total: readings.length,
            })}
          </p>
        )}

        <div className="grid-2">
          {readings.map((r) => {
            const done = progress[r.id];
            return (
              <button key={r.id} onClick={() => setReading(r)} className="tile">
                <div className="row-top">
                  <div className="heading">{r.title}</div>
                  {done && <span className="done-mark" title={t("grammar.completedLabel")}>✓</span>}
                </div>
                <div className="hint">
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
          <button onClick={generate} disabled={generating || !access.enabled} className="btn">
            {generating ? t("reading.generating") : t("reading.generate")}
          </button>
          {current && <p className="hint">{t("course.unit", { number: current.number })}</p>}
          {error && <p className="alert">{error}</p>}
        </div>
      </div>
    );
  }

  return <ReadingView reading={reading} locale={locale} onExit={() => setReading(null)} />;
}

async function saveReadingProgress(reading: Reading, answers: (number | null)[]) {
  const score = reading.questions.filter((q, i) => answers[i] === q.answer).length;
  await getDb().readingProgress.put({
    id: reading.id,
    score,
    total: reading.questions.length,
    completedAt: Date.now(),
  });
  scheduleSync();
}

function ReadingView({
  reading,
  locale,
  onExit,
}: {
  reading: Reading;
  locale: "en" | "es" | "nl";
  onExit: () => void;
}) {
  const { t } = useI18n();
  const [answers, setAnswers] = useState<(number | null)[]>(reading.questions.map(() => null));

  async function choose(i: number, option: number) {
    if (answers[i] !== null) return;
    const next = answers.map((v, idx) => (idx === i ? option : v));
    setAnswers(next);
    await logActivity();
    scheduleSync();
    if (next.every((v) => v !== null)) await saveReadingProgress(reading, next);
  }

  return (
    <div className="stack stack-6">
      <div className="row">
        <h1 className="title" lang="nl">
          {reading.title}
        </h1>
        <button onClick={onExit} className="btn-text">
          {t("reading.back")}
        </button>
      </div>

      <div>
        <SpeakButton
          text={reading.text}
          label={t("pronunciation.listenText")}
          variant="button"
        />
      </div>

      <div className="card card-lg loose pre-wrap" lang="nl">
        {reading.text}
      </div>

      <ol className="stack stack-4">
        {reading.questions.map((q, i) => {
          const picked = answers[i];
          return (
            <li key={i} className="card">
              <div className="prompt" lang="nl">
                {q.question}
              </div>
              <div className="choices">
                {q.options.map((opt, o) => {
                  const color =
                    picked === null
                      ? ""
                      : o === q.answer
                        ? "is-correct"
                        : picked === o
                          ? "is-wrong"
                          : "is-dim";
                  return (
                    <button
                      key={opt}
                      onClick={() => choose(i, o)}
                      className={`choice ${color}`}
                      lang="nl"
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {picked !== null && <div className="explain">{q.explanation[locale]}</div>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
