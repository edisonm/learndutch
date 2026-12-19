"use client";

import { useEffect, useState } from "react";
import { getDb, loadVocab, logActivity, type CardProgress } from "@/lib/db";
import { scheduleSync } from "@/lib/sync";
import { newProgress, schedule, type Grade } from "@/lib/srs";
import { generateVocab } from "@/lib/ai";
import type { Deck, VocabCard } from "@/content/vocab";
import { bandById } from "@/content/bands";
import { units, unitsByBand, unitById } from "@/content/units";
import { useCoursePreference } from "@/lib/course-preference";
import { useI18n } from "@/i18n/provider";
import { AiGate } from "@/components/ai-gate";
import { useAiAccess } from "@/lib/ai-settings";
import { SpeakButton } from "@/components/speak-button";

const SESSION_SIZE = 20;
const GENERATE_COUNT = 15;
const GENERATE_DEFAULT_MS = 18_000;
const GENERATE_DURATION_KEY = "learndutch.generateMs";
const GENERATE_TICK_MS = 500;

function expectedGenerateMs(): number {
  const stored = Number(localStorage.getItem(GENERATE_DURATION_KEY));
  return Number.isFinite(stored) && stored > 0 ? stored : GENERATE_DEFAULT_MS;
}

async function loadAllCards() {
  const all = await loadVocab();
  const progress = new Map((await getDb().cards.toArray()).map((p) => [p.id, p]));
  const now = Date.now();
  const counts: Record<string, number> = {};
  for (const c of all) {
    const p = progress.get(c.id);
    if (!p || p.due <= now) counts[c.deck] = (counts[c.deck] ?? 0) + 1;
  }
  return { all, counts };
}

async function loadDeckQueue(deck: Deck) {
  const db = getDb();
  const cards = (await loadVocab()).filter((v) => v.deck === deck);
  const rows = await db.cards.bulkGet(cards.map((c) => c.id));
  const progress = new Map<string, CardProgress>();
  rows.forEach((r, i) => r && progress.set(cards[i].id, r));
  const now = Date.now();
  const due = cards
    .map((c) => ({ c, p: progress.get(c.id) ?? newProgress(c.id) }))
    .filter(({ p }) => p.due <= now)
    .sort((a, b) => a.p.due - b.p.due)
    .slice(0, SESSION_SIZE)
    .map(({ c }) => c);
  return { inDeck: cards.length, due };
}

export default function FlashcardsPage() {
  const { locale, t } = useI18n();
  const [unit] = useCoursePreference();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<VocabCard[] | null>(null);
  const [dueCounts, setDueCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (deck) return;
    loadAllCards().then(({ all, counts }) => {
      setCards(all);
      setDueCounts(counts);
    });
  }, [deck]);

  if (!deck) {
    // The band is chosen on the dashboard; show only that band's decks.
    const current = unitById(unit);
    const band = current ? bandById(current.band) : undefined;
    const decks = band ? unitsByBand(band.id) : units;
    return (
      <div className="stack stack-4">
        <h1 className="title">{t("nav.flashcards")}</h1>
        {band && <p className="hint">{band.title[locale]}</p>}
        <div className="grid-3">
          {decks.map((c) => {
            const count = cards?.filter((v) => v.deck === c.id).length ?? 0;
            return (
              <button key={c.id} onClick={() => setDeck(c.id)} className="tile">
                <div className="hint">
                  {c.level} · {t("course.unit", { number: c.number })}
                </div>
                <div className="heading">{c.title[locale]}</div>
                <div className="hint">
                  {count > 0 ? t("flashcards.words", { count }) : t("flashcards.noWords")}
                  {count > 0 && ` · ${t("flashcards.due", { count: dueCounts[c.id] ?? 0 })}`}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return <Review deck={deck} onExit={() => setDeck(null)} />;
}

function Review({ deck, onExit }: { deck: Deck; onExit: () => void }) {
  const { locale, t } = useI18n();
  const access = useAiAccess();
  const [queue, setQueue] = useState<VocabCard[] | null>(null);
  const [inDeck, setInDeck] = useState(0);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function applyQueue(result: { inDeck: number; due: VocabCard[] }) {
    setInDeck(result.inDeck);
    setQueue(result.due);
    setIndex(0);
    setDone(0);
  }

  useEffect(() => {
    loadDeckQueue(deck).then(applyQueue);
  }, [deck]);

  const current = queue?.[index];

  async function grade(g: Grade) {
    if (!current) return;
    const db = getDb();
    const row = (await db.cards.get(current.id)) ?? newProgress(current.id);
    await db.cards.put(schedule(row, g));
    await logActivity();
    scheduleSync();
    setDone((d) => d + 1);
    setRevealed(false);
    setIndex((i) => i + 1);
  }

  async function generate() {
    if (!access.enabled) return;
    const perCardMs = expectedGenerateMs() / GENERATE_COUNT;
    const started = Date.now();
    setProgress(1);
    setError(null);
    const timer = setInterval(() => {
      const elapsed = Date.now() - started;
      setProgress(Math.min(Math.floor(elapsed / perCardMs) + 1, GENERATE_COUNT - 1));
    }, GENERATE_TICK_MS);
    try {
      const existing = (await loadVocab()).filter((v) => v.deck === deck).map((v) => v.nl);
      const cards = await generateVocab(deck, GENERATE_COUNT, existing);
      const db = getDb();
      const known = new Set(existing.map((w) => w.toLowerCase()));
      const fresh = cards.filter((c) => !known.has(c.nl.toLowerCase()));
      await db.generatedCards.bulkPut(fresh);
      localStorage.setItem(GENERATE_DURATION_KEY, String(Date.now() - started));
      scheduleSync();
      applyQueue(await loadDeckQueue(deck));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    } finally {
      clearInterval(timer);
      setProgress(null);
    }
  }

  const unit = units.find((c) => c.id === deck);
  const title = unit && `${unit.level} · ${t("course.unit", { number: unit.number })} · ${unit.title[locale]}`;

  return (
    <div className="stack stack-6">
      <div className="row">
        <h1 className="title">{title}</h1>
        <button onClick={onExit} className="btn-text">
          {t("flashcards.backToDecks")}
        </button>
      </div>

      {queue === null && <p className="muted">{t("flashcards.loading")}</p>}

      {queue && queue.length === 0 && (
        <p className="card card-lg">
          {inDeck > 0 ? t("flashcards.nothingDue") : t("flashcards.noWords")}
        </p>
      )}

      {queue && queue.length > 0 && !current && (
        <p className="card card-lg">
          {t("flashcards.sessionComplete", { count: done })}
        </p>
      )}

      {current && (
        <div className="stack stack-4">
          <div className="hint">
            {index + 1} / {queue?.length}
          </div>
          <div className="flash-card">
            <div className="flash-word-row">
              <div className="big-text" lang="nl">
                {current.nl}
              </div>
              <SpeakButton text={current.nl} />
            </div>
            {current.example && (
              <div className="example">
                <span lang="nl">{current.example}</span> <SpeakButton text={current.example} />
              </div>
            )}
            {revealed ? (
              <div className="answer">{current.gloss[locale]}</div>
            ) : (
              <button onClick={() => setRevealed(true)} className="btn-primary btn-reveal">
                {t("flashcards.showAnswer")}
              </button>
            )}
          </div>
          {revealed && (
            <div className="grid-4">
              <GradeButton label={t("flashcards.again")} onClick={() => grade("again")} />
              <GradeButton label={t("flashcards.hard")} onClick={() => grade("hard")} />
              <GradeButton label={t("flashcards.good")} onClick={() => grade("good")} />
              <GradeButton label={t("flashcards.easy")} onClick={() => grade("easy")} />
            </div>
          )}
        </div>
      )}

      <div className="stack stack-3">
        <AiGate />
        <button onClick={generate} disabled={progress !== null || !access.enabled} className="btn">
          {progress !== null
            ? t("flashcards.generatingProgress", { done: progress, total: GENERATE_COUNT })
            : t("flashcards.generate", { count: GENERATE_COUNT })}
        </button>
        {error && <p className="alert">{error}</p>}
      </div>
    </div>
  );
}

function GradeButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="btn btn-compact">
      {label}
    </button>
  );
}
