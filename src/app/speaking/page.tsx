"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { loadReadings, loadVocab, logActivity } from "@/lib/db";
import { scheduleSync } from "@/lib/sync";
import { useCoursePreference } from "@/lib/course-preference";
import { CourseSelect } from "@/components/course-select";
import { useI18n } from "@/i18n/provider";
import { hasDutchVoice, speakDutch, stopSpeaking } from "@/lib/speech";
import { listenDutch, recognitionSupported, stopListening } from "@/lib/recognition";
import { unitSentences, compareDictation, shuffle, type DictationResult } from "@/lib/listening";

type Mode = "sentence" | "word";
type Item = { target: string; prompt: string };

const ROUND_SIZE = 10;
const ARTICLE = /^(de|het|een)\s+/i;

const noopSubscribe = () => () => {};

function judge(mode: Mode, target: string, heard: string): DictationResult {
  const direct = compareDictation(target, heard);
  if (mode !== "word" || direct.correct) return direct;
  const bare = target.replace(ARTICLE, "");
  const heardBare = heard.replace(ARTICLE, "");
  const bareResult = compareDictation(bare, heard);
  if (bareResult.correct) return bareResult;
  const heardResult = compareDictation(target, heardBare);
  return heardResult.correct ? heardResult : direct;
}

export default function SpeakingPage() {
  const { locale, t } = useI18n();
  const [unit] = useCoursePreference();
  const [mode, setMode] = useState<Mode>("sentence");
  const [items, setItems] = useState<Item[]>([]);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [result, setResult] = useState<DictationResult | null>(null);
  const [voice, setVoice] = useState<boolean | null>(null);
  const supported = useSyncExternalStore(noopSubscribe, recognitionSupported, () => null);
  const [empty, setEmpty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    hasDutchVoice().then(setVoice);
    return () => {
      stopSpeaking();
      stopListening();
    };
  }, []);

  const total = items.length;
  const finished = started && index >= total;
  const current = items[index];

  function resetItem() {
    setSolved(false);
    setListening(false);
    setHeard(null);
    setResult(null);
    setError(null);
  }

  async function begin(nextMode: Mode) {
    stopSpeaking();
    stopListening();
    const [vocab, readings] = await Promise.all([loadVocab(), loadReadings(unit)]);
    const unitWords = vocab.filter((w) => w.deck === unit);
    const next: Item[] =
      nextMode === "sentence"
        ? unitSentences(unitWords, readings.map((r) => r.text), ROUND_SIZE).map((s) => ({
            target: s,
            prompt: s,
          }))
        : shuffle(unitWords)
            .slice(0, ROUND_SIZE)
            .map((w) => ({ target: w.nl, prompt: w.gloss[locale] }));

    setEmpty(next.length === 0);
    if (next.length === 0) return;
    setMode(nextMode);
    setItems(next);
    setIndex(0);
    setScore(0);
    resetItem();
    setStarted(true);
  }

  function back() {
    stopSpeaking();
    stopListening();
    setStarted(false);
    setEmpty(false);
    setItems([]);
    resetItem();
  }

  async function listen() {
    if (!current) return;
    setError(null);
    try {
      await speakDutch(current.target);
    } catch {
      setError(t("listening.noVoice"));
    }
  }

  async function speak() {
    if (!current || listening) return;
    stopSpeaking();
    setError(null);
    setHeard(null);
    setResult(null);
    setListening(true);
    try {
      const said = await listenDutch();
      setHeard(said);
      if (!said) {
        setError(t("speaking.nothingHeard"));
        return;
      }
      const verdict = judge(mode, current.target, said);
      setResult(verdict);
      if (verdict.correct && !solved) {
        setSolved(true);
        setScore((s) => s + 1);
      }
    } catch (e) {
      const code = e instanceof Error ? e.message : "";
      setError(
        code === "not-allowed" || code === "service-not-allowed"
          ? t("speaking.micDenied")
          : code === "unsupported"
            ? t("speaking.unsupported")
            : t("speaking.error"),
      );
    } finally {
      setListening(false);
    }
  }

  function next() {
    stopSpeaking();
    stopListening();
    if (index + 1 >= total) {
      logActivity().catch(() => {});
      scheduleSync();
    }
    setIndex((i) => i + 1);
    resetItem();
  }

  if (!started) {
    return (
      <div className="stack stack-4">
        <div className="row">
          <h1 className="title">{t("speaking.title")}</h1>
          <CourseSelect />
        </div>
        <p className="muted">{t("speaking.intro")}</p>
        {supported === false && <p className="notice muted">{t("speaking.unsupported")}</p>}
        {voice === false && <p className="notice muted">{t("listening.noVoice")}</p>}
        {empty && <p className="notice muted">{t("speaking.noContent")}</p>}
        <div className="row-gap">
          <button onClick={() => begin("sentence")} className="btn-primary" disabled={supported === false}>
            {t("speaking.modeSentence")}
          </button>
          <button onClick={() => begin("word")} className="btn" disabled={supported === false}>
            {t("speaking.modeWord")}
          </button>
        </div>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="stack stack-4">
        <h1 className="title">{t("speaking.title")}</h1>
        <p className="heading">{t("listening.score", { score, total })}</p>
        <p className="hint">{t("speaking.scoreNote")}</p>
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

  return (
    <div className="stack stack-6">
      <div className="row">
        <h1 className="title">{t("speaking.title")}</h1>
        <div className="row-gap">
          <span className="hint">{t("listening.progress", { done: index + 1, total })}</span>
          <button onClick={back} className="btn-text">
            {t("listening.back")}
          </button>
        </div>
      </div>

      <div className="card stack stack-4">
        <p className="muted">{mode === "sentence" ? t("speaking.sentencePrompt") : t("speaking.wordPrompt")}</p>
        <div className="prompt" lang={mode === "sentence" ? "nl" : undefined}>
          {current.prompt}
        </div>

        <div className="row-gap">
          <button onClick={listen} disabled={listening} className="btn">
            {t("listening.play")}
          </button>
          <button onClick={speak} disabled={listening} className="btn-primary">
            {listening ? t("speaking.listening") : result ? t("speaking.retry") : t("speaking.speak")}
          </button>
        </div>

        {heard !== null && heard !== "" && (
          <p className="hint">
            {t("speaking.youSaid")}: <span className="heading">{heard}</span>
          </p>
        )}

        {result && (
          <div className="explain">
            <p className={result.correct ? "prompt" : "prompt word-miss"}>
              {result.correct ? t("listening.right") : t("listening.wrongAnswer")}
            </p>
            {!result.correct && (
              <p className="hint" lang="nl">
                {result.words.map((w, i) => (
                  <span key={i} className={w.ok ? undefined : "word-miss"}>
                    {w.word}{" "}
                  </span>
                ))}
              </p>
            )}
            {!result.correct && (
              <p className="hint">
                {t("listening.correctAnswerLabel")}{" "}
                <span lang="nl">{current.target}</span>
              </p>
            )}
            {!result.correct && <p className="hint">{t("speaking.recognitionNote")}</p>}
            <div className="space-top">
              <button onClick={next} className="btn-primary">
                {t("listening.next")}
              </button>
            </div>
          </div>
        )}
      </div>

      {error && <p className="alert">{error}</p>}
    </div>
  );
}
