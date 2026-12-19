"use client";

import { useState } from "react";
import { askAI, type ChatMessage } from "@/lib/ai";
import { getDb, logActivity } from "@/lib/db";
import { newId } from "@/lib/snapshot";
import { scheduleSync } from "@/lib/sync";
import { useCoursePreference } from "@/lib/course-preference";
import { CourseSelect } from "@/components/course-select";
import { useI18n } from "@/i18n/provider";
import { AiGate } from "@/components/ai-gate";
import { useAiAccess } from "@/lib/ai-settings";

export default function ChatPage() {
  const { locale, t } = useI18n();
  const access = useAiAccess();
  const [unit] = useCoursePreference();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<number | null>(null);

  async function send() {
    const content = input.trim();
    if (!content || busy || !access.enabled) return;
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError(null);
    try {
      const reply = await askAI("chat", next, locale, unit);
      const updated: ChatMessage[] = [...next, { role: "assistant", content: reply }];
      setMessages(updated);
      const db = getDb();
      if (conversationId === null) {
        const id = await db.conversations.add({ uid: newId(), at: Date.now(), messages: updated });
        setConversationId(id);
      } else {
        await db.conversations.update(conversationId, { messages: updated, updatedAt: Date.now() });
      }
      await logActivity();
      scheduleSync();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  function newChat() {
    setMessages([]);
    setConversationId(null);
    setError(null);
  }

  return (
    <div className="stack stack-6">
      <div className="row">
        <h1 className="title">{t("nav.conversation")}</h1>
        <div className="row-gap">
          <CourseSelect />
          <button onClick={newChat} className="btn-text">
            {t("chat.newConversation")}
          </button>
        </div>
      </div>
      <p className="muted">{t("chat.intro")}</p>
      <AiGate />

      <div className="card chat-log">
        {messages.length === 0 && <p className="muted">{t("chat.starter")}</p>}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "bubble bubble-user" : "bubble"}>
            {m.content}
          </div>
        ))}
        {busy && <div className="hint">…</div>}
      </div>

      {error && <p className="alert">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="chat-form"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
          disabled={!access.enabled}
          placeholder="Typ hier…"
          className="field field-lg field-grow"
        />
        <button type="submit" disabled={busy || !input.trim() || !access.enabled} className="btn-primary">
          {t("chat.send")}
        </button>
      </form>
    </div>
  );
}
