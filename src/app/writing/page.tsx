"use client";

import { useState } from "react";
import { askAI } from "@/lib/ai";
import { getDb, logActivity } from "@/lib/db";
import { newId } from "@/lib/snapshot";
import { scheduleSync } from "@/lib/sync";
import { useCoursePreference } from "@/lib/course-preference";
import { CourseSelect } from "@/components/course-select";
import { useI18n } from "@/i18n/provider";
import { AiGate } from "@/components/ai-gate";
import { useAiAccess } from "@/lib/ai-settings";

export default function WritingPage() {
  const { locale, t } = useI18n();
  const access = useAiAccess();
  const [unit] = useCoursePreference();
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const input = text.trim();
    if (!input || !access.enabled) return;
    setBusy(true);
    setError(null);
    try {
      const reply = await askAI("correct", [{ role: "user", content: input }], locale, unit);
      setFeedback(reply);
      await getDb().writings.add({ uid: newId(), at: Date.now(), input, feedback: reply });
      await logActivity();
      scheduleSync();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack stack-6">
      <div className="row">
        <h1 className="title">{t("writing.title")}</h1>
        <CourseSelect />
      </div>
      <p className="muted">{t("writing.intro")}</p>
      <AiGate />

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={2000}
        disabled={!access.enabled}
        rows={6}
        placeholder="Schrijf hier je tekst…"
        className="field field-lg field-wide"
      />
      <div className="row-gap">
        <button onClick={submit} disabled={busy || !text.trim() || !access.enabled} className="btn-primary">
          {busy ? t("writing.checking") : t("writing.check")}
        </button>
        <span className="hint">{text.length} / 2000</span>
      </div>

      {error && <p className="alert">{error}</p>}
      {feedback && <div className="card pre-wrap">{feedback}</div>}
    </div>
  );
}
