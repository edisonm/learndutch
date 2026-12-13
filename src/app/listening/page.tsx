"use client";

import { useEffect, useState } from "react";
import { loadReadings, loadVocab, logActivity } from "@/lib/db";
import { scheduleSync } from "@/lib/sync";
import { useCoursePreference } from "@/lib/course-preference";
import { CourseSelect } from "@/components/course-select";
import { useI18n } from "@/i18n/provider";
import { hasDutchVoice, speakDutch, stopSpeaking } from "@/lib/speech";
import {
  buildChooseQuestions,
  unitSentences,
  compareDictation,
  type ChooseQuestion,
  type DictationResult,
} from "@/lib/listening";

type Mode = "dictation" | "choose";

const ROUND_SIZE = 10;

export default function ListeningPage() {
  const { locale, t } = useI18n();
  const [unit] = useCoursePreference();
  const [mode, setMode] = useState<Mode>("dictation");
  const [sentences, setSentences] = useState<string[]>([]);
  const [questions, setQuestions] = useState<ChooseQuestion[]>([]);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [played, setPlayed] = useState(false);
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState<DictationResult | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [voice, setVoice] = useState<boolean | null>(null);
  const [empty, setEmpty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    hasDutchVoice().then(setVoice);
    return () => stopSpeaking();
  }, []);

  const total = mode === "dictation" ? sentences.length : questions.length;
  const finished = started && index >= total;

  function resetRound() {
    setIndex(0);
    setScore(0);
    setPlayed(false);
    setTyped("");
    setChecked(null);
    setPicked(null);
    setError(null);
  }

  async function begin(nextMode: Mode) {
    stopSpeaking();
    const [vocab, readings] = await Promise.all([loadVocab(), loadReadings(unit)]);
    const unitWords = vocab.filter((w) => w.deck === unit);
    const pool = unitSentences(unitWords, readings.map((r) => r.text), ROUND_SIZE);
    const chooseSet = buildChooseQuestions(unitWords, vocab, locale, ROUND_SIZE);

    const available = nextMode === "dictation" ? pool.length > 0 : chooseSet.length > 0;
    setEmpty(!available);
    if (!available) return;

    setMode(nextMode);
    setSentences(pool);
    setQuestions(chooseSet);
    resetRound();
    setStarted(true);
  }

  function back() {
    stopSpeaking();
    setStarted(false);
    setEmpty(false);
    resetRound();
  }

  async function play() {
    const text = mode === "dictation" ? sentences[index] : questions[index]?.word.nl;
    if (!text) return;
    setError(null);
    try {
      await speakDutch(text);
      setPlayed(true);
    } catch {
      setError(t("listening.noVoice"));
    }
  }

  function check() {
    if (checked) return;
    const result = compareDictation(sentences[index], typed);
    setChecked(result);
    if (result.correct) setScore((s) => s + 1);
  }

  function pick(option: number) {
    if (picked !== null) return;
    setPicked(option);
    if (option === questions[index].answer) setScore((s) => s + 1);
  }

  function next() {
    stopSpeaking();
    if (index + 1 >= total) {
      logActivity().catch(() => {});
      scheduleSync();
    }
    setIndex((i) => i + 1);
    setPlayed(false);
    setTyped("");
    setChecked(null);
    setPicked(null);
    setError(null);
  }

  if (!started) {
    return (
      <div className="stack stack-4">
        <div className="row">
          <h1 className="title">{t("listening.title")}</h1>
          <CourseSelect />
        </div>
        <p className="muted">{t("listening.intro")}</p>
        {voice === false && <p className="notice muted">{t("listening.noVoice")}</p>}
        {empty && <p className="notice muted">{t("listening.noContent")}</p>}
        <div className="row-gap">
          <button onClick={() => begin("dictation")} className="btn-primary">
            {t("listening.modeDictation")}
          </button>
          <button onClick={() => begin("choose")} className="btn">
            {t("listening.modeChoose")}
          </button>
        </div>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="stack stack-4">
        <h1 className="title">{t("listening.title")}</h1>
        <p className="heading">{t("listening.score", { score, total })}</p>
        <div className="row-gap">
          <button onClick={() => begin(mode)} className="btn">
            {t("listening.new")}
          </button>
          <button onClick={back} className="btn-text">
            {t("listening.back")}
          </button>
        </div>
      </div>
    );
  }

  const question = questions[index];

  return (
    <div className="stack stack-6">
      <div className="row">
        <h1 className="title">{t("listening.title")}</h1>
        <div className="row-gap">
          <span className="hint">{t("listening.progress", { done: index + 1, total })}</span>
          <button onClick={back} className="btn-text">
            {t("listening.back")}
          </button>
        </div>
      </div>

      <div className="card stack stack-4">
        <div>
          <button onClick={play} className="btn-primary">
            {played ? t("listening.replay") : t("listening.play")}
          </button>
        </div>

        {mode === "dictation" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (checked) next();
              else check();
            }}
            className="stack stack-3"
          >
            <p className="muted">{t("listening.dictationPrompt")}</p>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={checked !== null}
              maxLength={300}
              autoComplete="off"
              className="field field-lg field-wide"
            />
            {checked && (
              <div className="explain">
                <p className={checked.correct ? "prompt" : "prompt word-miss"}>
                  {checked.correct ? t("listening.right") : t("listening.wrongAnswer")}
                </p>
                {!checked.correct && (
                  <>
                    <p>
                      {t("listening.correctAnswerLabel")}{" "}
                      <span lang="nl">{sentences[index]}</span>
                    </p>
                    <p className="hint" lang="nl">
                      {checked.words.map((w, i) => (
                        <span key={i} className={w.ok ? undefined : "word-miss"}>
                          {w.word}{" "}
                        </span>
                      ))}
                    </p>
                  </>
                )}
              </div>
            )}
            <div>
              <button type="submit" disabled={!checked && !typed.trim()} className="btn-primary">
                {checked ? t("listening.next") : t("listening.check")}
              </button>
            </div>
          </form>
        ) : (
          <div className="stack stack-3">
            <p className="muted">{t("listening.choosePrompt")}</p>
            <div className="choices">
              {question.options.map((opt, o) => {
                let color = "";
                if (picked !== null) {
                  if (o === question.answer) color = "is-correct";
                  else if (o === picked) color = "is-wrong";
                  else color = "is-dim";
                }
                return (
                  <button
                    key={opt}
                    disabled={picked !== null}
                    onClick={() => pick(o)}
                    className={`choice ${color}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div>
                <p className="prompt">
                  {picked === question.answer ? t("listening.right") : t("listening.wrongAnswer")}
                </p>
                <p className="hint">
                  {t("listening.correctAnswerLabel")}{" "}
                  <span lang="nl">{question.word.nl}</span>
                </p>
                <div className="space-top">
                  <button onClick={next} className="btn-primary">
                    {t("listening.next")}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {error && <p className="alert">{error}</p>}
    </div>
  );
}
