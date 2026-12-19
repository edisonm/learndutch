"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/provider";
import { hasDutchVoice, speakDutch, stopSpeaking } from "@/lib/speech";
import { listenDutch, recognitionSupported, stopListening } from "@/lib/recognition";
import { compareDictation, type DictationResult } from "@/lib/listening";
import { readScoped, writeScoped } from "@/lib/current-user";
import { isLoginPath } from "@/lib/paths";

const MAX_SELECTION = 280;
const noopSubscribe = () => () => {};

type Selection = { text: string; x: number; y: number; below: boolean };

/**
 * Dutch content is marked with lang="nl". The root <html> element also carries
 * the UI locale, so it never counts as a Dutch mark.
 */
function isDutchMarked(element: Element | null): boolean {
  const marked = element?.closest("[lang='nl']");
  return Boolean(marked) && marked !== document.documentElement;
}

export function PronunciationTool() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [lastText, setLastText] = useState("");
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState("");
  const [heard, setHeard] = useState<string | null>(null);
  const [result, setResult] = useState<DictationResult | null>(null);
  const [listening, setListening] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [voice, setVoice] = useState<boolean | null>(null);
  const [showOnSelect, setShowOnSelect] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      return readScoped("pronunciation.showOnSelect") !== "false";
    } catch {
      return true;
    }
  });
  const [error, setError] = useState<string | null>(null);
  const supported = useSyncExternalStore(noopSubscribe, recognitionSupported, () => null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const runId = useRef(0);

  useEffect(() => {
    let alive = true;
    hasDutchVoice().then((ok) => {
      if (alive) setVoice(ok);
    });
    return () => {
      alive = false;
      runId.current += 1;
      stopSpeaking();
      stopListening();
    };
  }, []);

  useEffect(() => {
    if (!showOnSelect && !open) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
      const range = sel.getRangeAt(0);
      const node = range.commonAncestorContainer;
      const element = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
      if (
        !element ||
        element.closest("input, textarea, [contenteditable='true'], [data-pronunciation-ui]")
      ) {
        return;
      }
      const text = sel.toString().replace(/\s+/g, " ").trim();
      const rect = range.getBoundingClientRect();
      if (!text || text.length > MAX_SELECTION || (rect.width === 0 && rect.height === 0)) return;
      // Only offer the helper for Dutch text: the selection's container or
      // starting point must sit inside an element marked with lang="nl".
      const anchorNode = sel.anchorNode;
      const anchorElement =
        anchorNode == null
          ? null
          : anchorNode.nodeType === Node.ELEMENT_NODE
            ? (anchorNode as Element)
            : anchorNode.parentElement;
      if (!isDutchMarked(element) && !isDutchMarked(anchorElement)) {
        setSelection(null);
        return;
      }
      setLastText(text);
      if (open) {
        stopSpeaking();
        setPlaying(false);
        setTarget(text);
        setHeard(null);
        setResult(null);
        setError(null);
        return;
      }
      const half = 140;
      const x = Math.min(Math.max(rect.left + rect.width / 2, half), window.innerWidth - half);
      const below = rect.top < 80;
      setSelection({ text, x, y: below ? rect.bottom + 8 : rect.top - 8, below });
    };

    const schedule = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };

    document.addEventListener("selectionchange", schedule);
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", schedule);
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
    };
  }, [showOnSelect, open]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const element = e.target as Element | null;
      if (element?.closest("[data-pronunciation-ui]")) return;
      setSelection(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSelection(null);
      if (!open) return;
      runId.current += 1;
      stopSpeaking();
      stopListening();
      setPlaying(false);
      setListening(false);
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches) return;
    textareaRef.current?.focus();
  }, [open]);

  function toggleListen(text: string) {
    const value = text.trim();
    if (!value) {
      setError(t("pronunciation.empty"));
      return;
    }
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setError(null);
    setPlaying(true);
    speakDutch(value, { onEnd: () => setPlaying(false) }).catch((e) => {
      setPlaying(false);
      const code = e instanceof Error ? e.message : "";
      setError(
        code === "no-dutch-voice" || code === "speech-unsupported"
          ? t("listening.noVoice")
          : t("pronunciation.voiceError"),
      );
    });
  }

  function openWith(text: string) {
    setTarget(text);
    setHeard(null);
    setResult(null);
    setError(null);
    setSelection(null);
    setOpen(true);
  }

  function close() {
    runId.current += 1;
    stopSpeaking();
    stopListening();
    setPlaying(false);
    setListening(false);
    setOpen(false);
  }

  function updateTarget(value: string) {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
    }
    setTarget(value);
    setHeard(null);
    setResult(null);
    setError(null);
  }

  function clear() {
    runId.current += 1;
    stopSpeaking();
    setPlaying(false);
    setTarget("");
    setHeard(null);
    setResult(null);
    setError(null);
  }

  async function practise() {
    const value = target.trim();
    if (!value) {
      setError(t("pronunciation.empty"));
      return;
    }
    if (listening) return;
    const id = ++runId.current;
    stopSpeaking();
    setPlaying(false);
    setError(null);
    setHeard(null);
    setResult(null);
    setListening(true);
    try {
      const said = await listenDutch();
      if (id !== runId.current) return;
      setHeard(said);
      if (!said) {
        setError(t("speaking.nothingHeard"));
        return;
      }
      setResult(compareDictation(value, said));
    } catch (e) {
      if (id !== runId.current) return;
      const code = e instanceof Error ? e.message : "";
      setError(
        code === "not-allowed" || code === "service-not-allowed"
          ? t("speaking.micDenied")
          : code === "unsupported"
            ? t("speaking.unsupported")
            : t("speaking.error"),
      );
    } finally {
      if (id === runId.current) setListening(false);
    }
  }

  function changeShowOnSelect(next: boolean) {
    setShowOnSelect(next);
    if (!next) setSelection(null);
    try {
      writeScoped("pronunciation.showOnSelect", String(next));
    } catch {
      // ignore storage failures
    }
  }

  if (isLoginPath(pathname)) return null;

  const matched = result?.words.filter((w) => w.ok).length ?? 0;

  return (
    <>
      {selection && !open && (
        <div
          className={`pronunciation-pop${selection.below ? " is-below" : ""}`}
          data-pronunciation-ui=""
          style={
            {
              "--pop-x": `${selection.x}px`,
              "--pop-y": `${selection.y}px`,
            } as CSSProperties
          }
        >
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => toggleListen(selection.text)}
          >
            <span aria-hidden="true">{playing ? "⏹" : "🔊"}</span>{" "}
            {playing ? t("pronunciation.stop") : t("pronunciation.listen")}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => openWith(selection.text)}
          >
            <span aria-hidden="true">🎤</span> {t("pronunciation.practise")}
          </button>
        </div>
      )}

      {!open && !selection && (
        <button
          type="button"
          className="pronunciation-fab"
          data-pronunciation-ui=""
          onClick={() => openWith(target || lastText)}
          aria-label={t("pronunciation.open")}
          title={t("pronunciation.open")}
        >
          <span aria-hidden="true">🔊</span>
          <span className="pronunciation-fab-label">{t("pronunciation.open")}</span>
        </button>
      )}

      {open && (
        <section
          className="pronunciation-panel card stack stack-3"
          role="dialog"
          aria-label={t("pronunciation.title")}
          data-pronunciation-ui=""
        >
          <div className="row">
            <h2 className="heading">{t("pronunciation.title")}</h2>
            <button type="button" className="btn-text" onClick={close}>
              {t("pronunciation.close")}
            </button>
          </div>

          <p className="hint">{t("pronunciation.hint")}</p>

          {voice === false && <p className="notice muted">{t("listening.noVoice")}</p>}
          {supported === false && <p className="notice muted">{t("speaking.unsupported")}</p>}

          <textarea
            ref={textareaRef}
            className="field field-wide pronunciation-input"
            rows={3}
            value={target}
            onChange={(e) => updateTarget(e.target.value)}
            placeholder={t("pronunciation.placeholder")}
          />

          <div className="row-gap pronunciation-actions">
            <button
              type="button"
              className="btn"
              onClick={() => toggleListen(target)}
              disabled={!target.trim()}
            >
              {playing ? t("pronunciation.stop") : t("pronunciation.listen")}
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={practise}
              disabled={!target.trim() || listening || supported === false}
            >
              {listening ? t("pronunciation.practising") : t("pronunciation.practise")}
            </button>
            <button type="button" className="btn-text" onClick={clear}>
              {t("pronunciation.clear")}
            </button>
          </div>

          {heard !== null && heard !== "" && (
            <p className="hint">
              {t("pronunciation.youSaid")}: <span className="heading">{heard}</span>
            </p>
          )}

          {result && (
            <div className="stack stack-3" aria-live="polite">
              <p className={result.correct ? "pronunciation-good" : "pronunciation-bad"}>
                {result.correct ? t("pronunciation.correct") : t("pronunciation.incorrect")}
              </p>
              <p className="hint">
                {t("pronunciation.matched", {
                  matched,
                  total: result.words.length,
                })}
              </p>
              <p className="pronunciation-words">
                {result.words.map((w, i) => (
                  <span key={`${w.word}-${i}`} className={w.ok ? "word-ok" : "word-miss"}>
                    {w.word}
                    {i < result.words.length - 1 ? " " : ""}
                  </span>
                ))}
              </p>
              {!result.correct && (
                <div>
                  <button
                    type="button"
                    className="btn"
                    onClick={practise}
                    disabled={listening || supported === false}
                  >
                    {t("pronunciation.tryAgain")}
                  </button>
                </div>
              )}
            </div>
          )}

          {error && <p className="alert">{error}</p>}

          <label className="pronunciation-toggle">
            <input
              type="checkbox"
              checked={!showOnSelect}
              onChange={(e) => changeShowOnSelect(!e.target.checked)}
            />
            <span>{t("pronunciation.disablePopover")}</span>
          </label>
        </section>
      )}
    </>
  );
}
