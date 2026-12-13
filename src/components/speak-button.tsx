"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/provider";
import { hasDutchVoice, speakDutch, stopSpeaking } from "@/lib/speech";

export function SpeakButton({
  text,
  label,
  className,
  variant = "icon",
}: {
  text: string;
  label?: string;
  className?: string;
  variant?: "icon" | "button";
}) {
  const { t } = useI18n();
  const [voice, setVoice] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  const value = text.trim();

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    return () => {
      if (playingRef.current) stopSpeaking();
    };
  }, [value]);

  useEffect(() => {
    let alive = true;
    hasDutchVoice().then((ok) => {
      if (alive) setVoice(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  function toggle() {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    if (!value) return;
    setPlaying(true);
    speakDutch(value, { onEnd: () => setPlaying(false) }).catch((e) => {
      setPlaying(false);
      if (e instanceof Error && e.message === "no-dutch-voice") setVoice(false);
    });
  }

  const classes =
    variant === "button"
      ? ["btn", className].filter(Boolean).join(" ")
      : ["speak-inline", className].filter(Boolean).join(" ");
  const title = voice === false ? t("listening.noVoice") : (label ?? t("pronunciation.listen"));

  return (
    <button
      type="button"
      className={classes}
      onClick={toggle}
      disabled={voice === false || !value}
      aria-label={label ?? t("pronunciation.listen")}
      aria-pressed={playing}
      title={title}
    >
      <span aria-hidden="true">{playing ? "⏹" : "🔊"}</span>
      {(label || variant === "button") && (
        <span>{playing ? t("pronunciation.stop") : (label ?? t("pronunciation.listen"))}</span>
      )}
    </button>
  );
}
