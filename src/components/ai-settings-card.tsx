"use client";

import Link from "next/link";
import { useState } from "react";
import { testAiConnection } from "@/lib/ai";
import {
  clearAiKey,
  saveAiSettings,
  useAiAccess,
  useAiSettings,
  validateAiSettings,
  type AiSettings,
} from "@/lib/ai-settings";
import { useI18n } from "@/i18n/provider";

export function AiSettingsCard() {
  const { t } = useI18n();
  const access = useAiAccess();
  const saved = useAiSettings();
  const capability = access.capability;
  const isGuest = capability?.authenticated === false;
  const [form, setForm] = useState<AiSettings>(saved);
  const [status, setStatus] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const hasSavedKey = saved.apiKey.trim().length > 0;

  function update(field: keyof AiSettings, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setStatus(null);
  }

  function save() {
    const error = validateAiSettings(form);
    if (error === "baseUrl") {
      setStatus(t("ai.errorBaseUrl"));
      return;
    }
    if (error === "model") {
      setStatus(t("ai.errorModel"));
      return;
    }
    const normalized: AiSettings = {
      apiKey: form.apiKey.trim(),
      baseUrl: form.baseUrl.trim() || "https://api.openai.com/v1",
      model: form.model.trim(),
    };
    saveAiSettings(normalized);
    setForm(normalized);
    setStatus(t("ai.saved"));
  }

  function clear() {
    clearAiKey();
    setForm((prev) => ({ ...prev, apiKey: "" }));
    setStatus(t("ai.cleared"));
  }

  async function test() {
    const error = validateAiSettings(form);
    if (error === "baseUrl") {
      setStatus(t("ai.errorBaseUrl"));
      return;
    }
    if (error === "model") {
      setStatus(t("ai.errorModel"));
      return;
    }
    if (!form.apiKey.trim()) {
      setStatus(t("ai.testFailed"));
      return;
    }
    setTesting(true);
    setStatus(t("ai.testing"));
    try {
      await testAiConnection(form);
      setStatus(t("ai.testOk"));
    } catch (e) {
      setStatus(`${t("ai.testFailed")} ${e instanceof Error ? e.message : ""}`.trim());
    } finally {
      setTesting(false);
    }
  }

  const intro = !capability
    ? null
    : isGuest
      ? capability.mode === "off"
        ? t("ai.disabled")
        : capability.allowUserKey
          ? t("ai.introGuestByok")
          : null
      : capability.mode === "byok"
        ? t("ai.introByok")
        : capability.mode === "both"
          ? t("ai.introBoth")
          : capability.mode === "server"
            ? t("ai.introServer")
            : t("ai.disabled");

  return (
    <section className="stack stack-4 card card-lg">
      <div>
        <h2 className="heading">{t("ai.settingsTitle")}</h2>
        {intro ? (
          <p className="muted">{intro}</p>
        ) : !capability ? (
          <p className="muted">{t("common.loading")}</p>
        ) : null}
      </div>

      {capability ? (
        <p className="hint">
          {t("ai.settingsTitle")}:{" "}
          {capability.mode === "off"
            ? t("ai.modeOff")
            : isGuest
              ? capability.allowUserKey
                ? t("ai.modeByok")
                : t("ai.modeServer")
              : capability.mode === "server"
                ? t("ai.modeServer")
                : capability.mode === "byok"
                  ? t("ai.modeByok")
                  : capability.serverKey && !hasSavedKey
                    ? t("ai.modeServer")
                    : t("ai.modeByok")}
        </p>
      ) : null}

      {capability?.mode === "off" ? <p className="notice alert">{t("ai.disabled")}</p> : null}

      {!isGuest && capability?.mode === "server" ? (
        <>
          <p className="notice">{t("ai.serverManaged")}</p>
          <p className="hint">{t("ai.usingServer")}</p>
        </>
      ) : null}

      {isGuest && capability && capability.mode !== "off" && !capability.allowUserKey ? (
        <p className="notice alert">
          {t("ai.needSignIn")}{" "}
          <Link href="/login">{t("nav.signIn")}</Link>
        </p>
      ) : null}

      {capability && capability.allowUserKey ? (
        <div className="stack stack-4">
          <p className="hint">
            {access.usesUserKey
              ? t("ai.usingOwn")
              : !isGuest && capability.serverKey
                ? t("ai.usingServer")
                : null}
          </p>
          {!isGuest && capability.mode === "both" && capability.serverKey ? (
            <p className="hint">{t("ai.optionalOverride")}</p>
          ) : null}
          {hasSavedKey ? <p className="hint">{t("ai.keyStored")}</p> : null}

          <label className="stack stack-2">
            <span className="hint">{t("ai.key")}</span>
            <input
              type="password"
              autoComplete="off"
              className="field"
              placeholder={t("ai.keyPlaceholder")}
              value={form.apiKey}
              onChange={(e) => update("apiKey", e.target.value)}
            />
            <span className="hint">{t("ai.keyHint")}</span>
          </label>

          <label className="stack stack-2">
            <span className="hint">{t("ai.baseUrl")}</span>
            <input
              type="url"
              autoComplete="off"
              className="field"
              value={form.baseUrl}
              onChange={(e) => update("baseUrl", e.target.value)}
            />
            <span className="hint">{t("ai.baseUrlHint")}</span>
          </label>

          <label className="stack stack-2">
            <span className="hint">{t("ai.model")}</span>
            <input
              type="text"
              autoComplete="off"
              className="field"
              value={form.model}
              onChange={(e) => update("model", e.target.value)}
            />
            <span className="hint">{t("ai.modelHint")}</span>
          </label>

          <p className="hint">{t("ai.warningShared")}</p>

          <div className="row-gap">
            <button type="button" className="btn-primary" onClick={save}>
              {t("ai.save")}
            </button>
            <button
              type="button"
              className="btn"
              onClick={test}
              disabled={testing || !form.apiKey.trim()}
            >
              {testing ? t("ai.testing") : t("ai.test")}
            </button>
            {hasSavedKey ? (
              <button type="button" className="btn" onClick={clear}>
                {t("ai.clear")}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {status ? (
        <p role="status" className="notice">
          {status}
        </p>
      ) : null}
    </section>
  );
}
