"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getDb, getStreak, getTodayCount } from "@/lib/db";
import { useI18n } from "@/i18n/provider";

type Stats = { today: number; streak: number; due: number };

export default function Dashboard() {
  const { t } = useI18n();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    (async () => {
      const [today, streak, cards] = await Promise.all([
        getTodayCount(),
        getStreak(),
        getDb().cards.where("due").belowOrEqual(Date.now()).count(),
      ]);
      setStats({ today, streak, due: cards });
    })();
  }, []);

  return (
    <div className="stack stack-8">
      <h1 className="title">{t("dashboard.title")}</h1>

      <section className="grid-stats">
        <Stat label={t("dashboard.practised")} value={stats?.today} />
        <Stat label={t("dashboard.streak")} value={stats?.streak} />
        <Stat label={t("dashboard.cardsDue")} value={stats?.due} />
      </section>

      <section className="grid-2">
        <Entry href="/flashcards" title={t("nav.flashcards")} text={t("dashboard.flashcards.text")} />
        <Entry href="/grammar" title={t("nav.grammar")} text={t("dashboard.grammar.text")} />
        <Entry href="/reading" title={t("nav.reading")} text={t("dashboard.reading.text")} />
        <Entry href="/quiz" title={t("quiz.title")} text={t("dashboard.quiz.text")} />
        <Entry href="/verbs" title={t("nav.verbs")} text={t("dashboard.verbs.text")} />
        <Entry href="/prepositions" title={t("nav.prepositions")} text={t("dashboard.prepositions.text")} />
        <Entry href="/writing" title={t("nav.writing")} text={t("dashboard.writing.text")} />
        <Entry href="/chat" title={t("nav.conversation")} text={t("dashboard.conversation.text")} />
        <Entry href="/listening" title={t("nav.listening")} text={t("dashboard.listening.text")} />
        <Entry href="/speaking" title={t("nav.speaking")} text={t("dashboard.speaking.text")} />
        <Entry href="/lists" title={t("nav.lists")} text={t("dashboard.lists.text")} />
        <Entry href="/backup" title={t("nav.backup")} text={t("dashboard.backup.text")} />
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value?: number }) {
  return (
    <div className="card">
      <div className="big-text">{value ?? "–"}</div>
      <div className="hint">{label}</div>
    </div>
  );
}

function Entry({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <Link href={href} className="tile">
      <div className="heading">{title}</div>
      <div className="hint">{text}</div>
    </Link>
  );
}
