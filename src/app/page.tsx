"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { bands } from "@/content/bands";
import { unitsByBand, unitById, unitTitle } from "@/content/units";
import type { BandId } from "@/content/types";
import { getDb, getStreak, getTodayCount } from "@/lib/db";
import { useCoursePreference } from "@/lib/course-preference";
import { useI18n } from "@/i18n/provider";

type Stats = { today: number; streak: number; due: number };

export default function Dashboard() {
  const { locale, t } = useI18n();
  const [stats, setStats] = useState<Stats | null>(null);
  const [unit, setUnit] = useCoursePreference();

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

  const current = unitById(unit);

  function chooseBand(band: BandId) {
    const [first] = unitsByBand(band);
    if (first) setUnit(first.id);
  }

  return (
    <div className="stack stack-8">
      <h1 className="title">{t("dashboard.title")}</h1>

      <section className="grid-stats">
        <Stat label={t("dashboard.practised")} value={stats?.today} />
        <Stat label={t("dashboard.streak")} value={stats?.streak} />
        <Stat label={t("dashboard.cardsDue")} value={stats?.due} />
      </section>

      <section className="stack stack-4">
        <div className="stack stack-3">
          <h2 className="section-title">{t("dashboard.progression.title")}</h2>
          <p className="hint">{t("dashboard.progression.hint")}</p>
        </div>
        <div className="grid-2">
          {bands.map((band) => (
            <button
              key={band.id}
              type="button"
              className={`tile${band.id === current?.band ? " is-active" : ""}`}
              aria-pressed={band.id === current?.band}
              onClick={() => chooseBand(band.id)}
            >
              <div className="heading">{band.title[locale]}</div>
              <div className="hint">{band.description[locale]}</div>
            </button>
          ))}
        </div>
        {current && (
          <p className="hint">
            {t("dashboard.currentUnit")}: {unitTitle(current.id, locale)}
          </p>
        )}
      </section>

      <section className="stack stack-4">
        <h2 className="section-title">{t("dashboard.settings.title")}</h2>
        <div className="grid-2">
          <Entry href="/lists" title={t("nav.lists")} text={t("dashboard.lists.text")} />
          <Entry href="/backup" title={t("nav.backup")} text={t("dashboard.backup.text")} />
        </div>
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
