"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useI18n } from "@/i18n/provider";
import type { MessageKey } from "@/i18n/messages";

export type AdminUser = {
  id: string;
  username: string;
  displayName: string;
  role: "admin" | "member";
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string | null;
  aiKeySet?: boolean;
  aiBaseUrl?: string | null;
  aiModel?: string | null;
};

const KNOWN_ERRORS = new Set([
  "invalidUsername",
  "invalidPassword",
  "displayNameRequired",
  "duplicate",
  "lastAdmin",
  "invalidAiKey",
  "invalidAiBaseUrl",
  "invalidAiModel",
  "aiKeyRequired",
  "aiBaseUrlRequired",
  "aiModelRequired",
  "aiAuthFailed",
  "aiUnreachable",
  "aiProviderError",
  "aiInvalidResponse",
]);

class AdminApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}

async function adminApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    cache: "no-store",
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (res.status === 401) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (typeof window !== "undefined") window.location.assign("/login");
    throw new AdminApiError("unauthorized", 401);
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new AdminApiError(data.error ?? "error", res.status);
  }
  return data;
}

function useAdminAiTools({
  baseUrl,
  apiKey,
  model,
  userId,
  storedBaseUrl,
  storedKeySet,
}: {
  baseUrl: string;
  apiKey: string;
  model: string;
  userId?: string;
  storedBaseUrl?: string | null;
  storedKeySet?: boolean;
}) {
  const { t } = useI18n();
  const [models, setModels] = useState<string[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testState, setTestState] = useState<{ ok: boolean; message: string } | null>(null);
  const requestSeq = useRef(0);

  const describeError = useCallback(
    (e: unknown) => {
      if (e instanceof AdminApiError && KNOWN_ERRORS.has(e.code)) {
        return t(`admin.${e.code}` as MessageKey);
      }
      return t("admin.aiRequestFailed");
    },
    [t],
  );

  const canUseStoredKey = Boolean(
    userId && storedKeySet && storedBaseUrl && baseUrl.trim() === storedBaseUrl.trim(),
  );

  const loadModels = useCallback(async () => {
    const url = baseUrl.trim();
    const key = apiKey.trim();
    const seq = ++requestSeq.current;
    setModelsError(null);
    if (url === "") {
      setModels([]);
      setModelsLoaded(false);
      setModelsError(t("admin.aiBaseUrlRequired"));
      return;
    }
    if (key === "" && !canUseStoredKey) {
      setModels([]);
      setModelsLoaded(false);
      setModelsError(t("admin.aiKeyRequired"));
      return;
    }
    setModelsLoading(true);
    try {
      const data = await adminApi<{ models: string[] }>("/api/users/ai-models", {
        method: "POST",
        body: JSON.stringify({
          aiBaseUrl: url,
          ...(key !== "" ? { aiApiKey: key } : {}),
          ...(userId ? { userId } : {}),
        }),
      });
      if (seq !== requestSeq.current) return;
      setModels(Array.isArray(data.models) ? data.models : []);
      setModelsLoaded(true);
    } catch (e) {
      if (seq !== requestSeq.current) return;
      setModels([]);
      setModelsLoaded(false);
      setModelsError(describeError(e));
    } finally {
      if (seq === requestSeq.current) setModelsLoading(false);
    }
  }, [apiKey, baseUrl, canUseStoredKey, describeError, t, userId]);

  const resetModels = useCallback(() => {
    requestSeq.current += 1;
    setModels([]);
    setModelsLoaded(false);
    setModelsError(null);
    setModelsLoading(false);
  }, []);

  const resetTest = useCallback(() => {
    setTestState(null);
  }, []);

  useEffect(() => {
    if (baseUrl.trim() === "" || apiKey.trim() === "") return;
    const timer = window.setTimeout(() => {
      void loadModels();
    }, 600);
    return () => window.clearTimeout(timer);
  }, [baseUrl, apiKey, loadModels]);

  const testConnection = useCallback(async () => {
    const url = baseUrl.trim();
    const key = apiKey.trim();
    const selectedModel = model.trim();
    setTestState(null);
    if (url === "") {
      setTestState({ ok: false, message: t("admin.aiBaseUrlRequired") });
      return;
    }
    if (key === "" && !canUseStoredKey) {
      setTestState({ ok: false, message: t("admin.aiKeyRequired") });
      return;
    }
    if (selectedModel === "") {
      setTestState({ ok: false, message: t("admin.aiModelRequired") });
      return;
    }
    setTesting(true);
    try {
      await adminApi<{ ok: boolean }>("/api/users/ai-test", {
        method: "POST",
        body: JSON.stringify({
          aiBaseUrl: url,
          ...(key !== "" ? { aiApiKey: key } : {}),
          aiModel: selectedModel,
          ...(userId ? { userId } : {}),
        }),
      });
      setTestState({ ok: true, message: t("admin.aiTestOk") });
    } catch (e) {
      setTestState({ ok: false, message: describeError(e) });
    } finally {
      setTesting(false);
    }
  }, [apiKey, baseUrl, canUseStoredKey, describeError, model, t, userId]);

  return {
    models,
    modelsLoading,
    modelsLoaded,
    modelsError,
    loadModels,
    resetModels,
    resetTest,
    testing,
    testState,
    testConnection,
  };
}

function AiModelsControls({
  tools,
  busy,
}: {
  tools: ReturnType<typeof useAdminAiTools>;
  busy: boolean;
}) {
  const { t } = useI18n();
  return (
    <>
      <div className="row-gap">
        <button
          type="button"
          className="btn btn-compact"
          disabled={busy || tools.modelsLoading}
          onClick={() => void tools.loadModels()}
        >
          {tools.modelsLoading ? t("admin.aiModelsLoading") : t("admin.aiLoadModels")}
        </button>
        {tools.modelsLoaded && tools.models.length > 0 ? (
          <span className="hint">{t("admin.aiModelsLoaded", { count: tools.models.length })}</span>
        ) : null}
        {tools.modelsLoaded && tools.models.length === 0 ? (
          <span className="hint">{t("admin.aiNoModels")}</span>
        ) : null}
      </div>
      {tools.modelsError ? (
        <p role="alert" className="alert">
          {tools.modelsError}
        </p>
      ) : null}
    </>
  );
}

function AdminUserAiEditor({
  user,
  busy,
  onUpdate,
}: {
  user: AdminUser;
  busy: boolean;
  onUpdate: (id: string, body: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useI18n();
  const [key, setKey] = useState("");
  const [baseUrl, setBaseUrl] = useState(user.aiBaseUrl ?? "");
  const [model, setModel] = useState(user.aiModel ?? "");
  const [localError, setLocalError] = useState<string | null>(null);
  const modelListId = useId();
  const tools = useAdminAiTools({
    baseUrl,
    apiKey: key,
    model,
    userId: user.id,
    storedBaseUrl: user.aiBaseUrl,
    storedKeySet: Boolean(user.aiKeySet),
  });

  function changeBaseUrl(value: string) {
    setBaseUrl(value);
    tools.resetModels();
    tools.resetTest();
  }

  function changeKey(value: string) {
    setKey(value);
    tools.resetModels();
    tools.resetTest();
  }

  function changeModel(value: string) {
    setModel(value);
    tools.resetTest();
  }

  async function saveAi() {
    const keyValue = key.trim();
    const baseUrlValue = baseUrl.trim();
    const modelValue = model.trim();
    const hasExisting = Boolean(user.aiKeySet);
    if (keyValue !== "" && baseUrlValue === "") {
      setLocalError(t("admin.aiBaseUrlRequired"));
      return;
    }
    if ((baseUrlValue !== "" || modelValue !== "") && keyValue === "" && !hasExisting) {
      setLocalError(t("admin.aiKeyRequired"));
      return;
    }
    if (baseUrlValue !== "" && modelValue === "") {
      setLocalError(t("admin.aiModelRequired"));
      return;
    }
    setLocalError(null);
    const body: Record<string, unknown> = { aiBaseUrl: baseUrlValue, aiModel: modelValue };
    if (keyValue !== "") body.aiApiKey = keyValue;
    const ok = await onUpdate(user.id, body);
    if (ok) {
      setKey("");
      tools.resetModels();
      tools.resetTest();
    }
  }

  async function clearAi() {
    if (!window.confirm(t("admin.clearAiKeyConfirm", { name: user.username }))) return;
    setLocalError(null);
    const ok = await onUpdate(user.id, { aiApiKey: "" });
    if (ok) {
      setKey("");
      setBaseUrl("");
      setModel("");
      tools.resetModels();
      tools.resetTest();
    }
  }

  return (
    <div className="stack stack-2">
      <div className="hint">
        {user.aiKeySet ? t("admin.aiKeyConfigured") : t("admin.aiKeyMissing")}
        {user.aiBaseUrl ? ` · ${user.aiBaseUrl}` : ""}
        {user.aiModel ? ` · ${t("admin.aiModel")}: ${user.aiModel}` : ""}
      </div>
      <div className="grid-2">
        <label className="stack stack-2">
          <span className="hint">{t("admin.aiBaseUrl")}</span>
          <input
            type="url"
            autoComplete="off"
            className="field"
            maxLength={2048}
            placeholder={t("admin.aiBaseUrlPlaceholder")}
            value={baseUrl}
            disabled={busy}
            onChange={(e) => changeBaseUrl(e.target.value)}
          />
        </label>
        <label className="stack stack-2">
          <span className="hint">{t("admin.setAiKey")}</span>
          <input
            type="password"
            autoComplete="off"
            className="field"
            maxLength={1024}
            placeholder={t("admin.aiKeyPlaceholder")}
            value={key}
            disabled={busy}
            onChange={(e) => changeKey(e.target.value)}
          />
        </label>
        <label className="stack stack-2">
          <span className="hint">{t("admin.aiModel")}</span>
          <input
            type="text"
            autoComplete="off"
            className="field"
            maxLength={200}
            list={modelListId}
            placeholder={t("admin.aiModelPlaceholder")}
            value={model}
            disabled={busy}
            onChange={(e) => changeModel(e.target.value)}
          />
          <datalist id={modelListId}>
            {tools.models.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>
      </div>
      <AiModelsControls tools={tools} busy={busy} />
      {localError ? (
        <p role="alert" className="alert">
          {localError}
        </p>
      ) : null}
      {tools.testState ? (
        <p role={tools.testState.ok ? "status" : "alert"} className={tools.testState.ok ? "notice" : "alert"}>
          {tools.testState.message}
        </p>
      ) : null}
      <div className="row-gap">
        <button type="button" className="btn btn-compact" disabled={busy} onClick={() => void saveAi()}>
          {t("admin.saveAiSettings")}
        </button>
        <button
          type="button"
          className="btn btn-compact"
          disabled={busy || tools.testing}
          onClick={() => void tools.testConnection()}
        >
          {tools.testing ? t("admin.aiTesting") : t("admin.aiTestConnection")}
        </button>
        {user.aiKeySet ? (
          <button type="button" className="btn btn-compact" disabled={busy} onClick={() => void clearAi()}>
            {t("admin.clearAiKey")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function AdminUsersCard({ currentUserId }: { currentUserId: string }) {
  const { t } = useI18n();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [aiKey, setAiKey] = useState("");
  const [aiBaseUrl, setAiBaseUrl] = useState("");
  const [aiModel, setAiModel] = useState("");
  const modelListId = useId();
  const aiTools = useAdminAiTools({
    baseUrl: aiBaseUrl,
    apiKey: aiKey,
    model: aiModel,
  });

  const errorMessage = useCallback(
    (e: unknown) => {
      if (e instanceof AdminApiError && KNOWN_ERRORS.has(e.code)) {
        return t(`admin.${e.code}` as MessageKey);
      }
      return t("admin.error");
    },
    [t],
  );

  function changeAiBaseUrl(value: string) {
    setAiBaseUrl(value);
    aiTools.resetModels();
    aiTools.resetTest();
  }

  function changeAiKey(value: string) {
    setAiKey(value);
    aiTools.resetModels();
    aiTools.resetTest();
  }

  function changeAiModel(value: string) {
    setAiModel(value);
    aiTools.resetTest();
  }

  useEffect(() => {
    let cancelled = false;
    adminApi<{ users: AdminUser[] }>("/api/users")
      .then((data) => {
        if (cancelled) return;
        setUsers(data.users);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(errorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [errorMessage]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const aiKeyValue = aiKey.trim();
    const aiBaseUrlValue = aiBaseUrl.trim();
    const aiModelValue = aiModel.trim();
    if (aiKeyValue !== "" || aiBaseUrlValue !== "" || aiModelValue !== "") {
      setStatus(null);
      if (aiKeyValue === "") {
        setError(t("admin.aiKeyRequired"));
        return;
      }
      if (aiBaseUrlValue === "") {
        setError(t("admin.aiBaseUrlRequired"));
        return;
      }
      if (aiModelValue === "") {
        setError(t("admin.aiModelRequired"));
        return;
      }
    }
    setBusy(true);
    setStatus(null);
    setError(null);
    try {
      const data = await adminApi<{ user: AdminUser }>("/api/users", {
        method: "POST",
        body: JSON.stringify({
          username,
          displayName,
          password,
          role,
          aiApiKey: aiKey,
          aiBaseUrl,
          aiModel,
        }),
      });
      setUsers((prev) => [...prev, data.user].sort((a, b) => a.username.localeCompare(b.username)));
      setUsername("");
      setDisplayName("");
      setPassword("");
      setRole("member");
      setAiKey("");
      setAiBaseUrl("");
      setAiModel("");
      aiTools.resetModels();
      aiTools.resetTest();
      setStatus(t("admin.created"));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function updateUser(id: string, body: Record<string, unknown>): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setStatus(null);
    setError(null);
    try {
      const data = await adminApi<{ user: AdminUser }>(`/api/users/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      setUsers((prev) => prev.map((u) => (u.id === id ? data.user : u)));
      setStatus(t("admin.updated"));
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function deleteUser(user: AdminUser) {
    if (busy) return;
    if (!window.confirm(t("admin.deleteConfirm", { name: user.username }))) return;
    setBusy(true);
    setStatus(null);
    setError(null);
    try {
      await adminApi<{ ok: boolean }>(`/api/users/${encodeURIComponent(user.id)}`, {
        method: "DELETE",
      });
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setStatus(t("admin.updated"));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function resetPassword(user: AdminUser) {
    const next = window.prompt(t("admin.passwordPrompt", { name: user.username }));
    if (next === null) return;
    if (next.length < 8) {
      setError(t("admin.invalidPassword"));
      return;
    }
    void updateUser(user.id, { password: next });
  }

  return (
    <section className="stack stack-4 card card-lg">
      <div>
        <h2 className="heading">{t("settings.usersTitle")}</h2>
        <p className="muted">{t("settings.usersIntro")}</p>
      </div>

      <form onSubmit={createUser} className="stack stack-4">
        <div className="grid-2">
          <label className="stack stack-2">
            <span className="hint">{t("admin.username")}</span>
            <input
              className="field"
              autoComplete="off"
              maxLength={64}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          <label className="stack stack-2">
            <span className="hint">{t("admin.displayName")}</span>
            <input
              className="field"
              autoComplete="off"
              maxLength={120}
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
          <label className="stack stack-2">
            <span className="hint">{t("admin.password")}</span>
            <input
              className="field"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={200}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label className="stack stack-2">
            <span className="hint">{t("admin.role")}</span>
            <select
              className="field"
              value={role}
              onChange={(e) => setRole(e.target.value === "admin" ? "admin" : "member")}
            >
              <option value="member">{t("admin.roleMember")}</option>
              <option value="admin">{t("admin.roleAdmin")}</option>
            </select>
          </label>
          <label className="stack stack-2">
            <span className="hint">{t("admin.aiBaseUrl")}</span>
            <input
              type="url"
              autoComplete="off"
              className="field"
              maxLength={2048}
              placeholder={t("admin.aiBaseUrlPlaceholder")}
              value={aiBaseUrl}
              onChange={(e) => changeAiBaseUrl(e.target.value)}
            />
            <span className="hint">{t("admin.aiBaseUrlHint")}</span>
          </label>
          <label className="stack stack-2">
            <span className="hint">{t("admin.aiKey")}</span>
            <input
              type="password"
              autoComplete="off"
              className="field"
              maxLength={1024}
              placeholder={t("admin.aiKeyPlaceholder")}
              value={aiKey}
              onChange={(e) => changeAiKey(e.target.value)}
            />
            <span className="hint">{t("admin.aiKeyHint")}</span>
          </label>
          <label className="stack stack-2">
            <span className="hint">{t("admin.aiModel")}</span>
            <input
              type="text"
              autoComplete="off"
              className="field"
              maxLength={200}
              list={modelListId}
              placeholder={t("admin.aiModelPlaceholder")}
              value={aiModel}
              onChange={(e) => changeAiModel(e.target.value)}
            />
            <datalist id={modelListId}>
              {aiTools.models.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <span className="hint">{t("admin.aiModelHint")}</span>
          </label>
        </div>
        <AiModelsControls tools={aiTools} busy={busy} />
        {aiTools.testState ? (
          <p role={aiTools.testState.ok ? "status" : "alert"} className={aiTools.testState.ok ? "notice" : "alert"}>
            {aiTools.testState.message}
          </p>
        ) : null}
        <div className="row-gap">
          <button type="submit" className="btn-primary" disabled={busy}>
            {t("admin.create")}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy || aiTools.testing}
            onClick={() => void aiTools.testConnection()}
          >
            {aiTools.testing ? t("admin.aiTesting") : t("admin.aiTestConnection")}
          </button>
        </div>
      </form>

      <div className="stack stack-3">
        <h3 className="heading">{t("admin.list")}</h3>
        {loading ? <p className="muted">{t("common.loading")}</p> : null}
        {!loading && users.length === 0 ? <p className="muted">{t("admin.noUsers")}</p> : null}
        {users.map((u) => (
          <div key={u.id} className="card stack stack-3">
            <div className="row">
              <div>
                <div className="heading">
                  {u.displayName} {u.id === currentUserId ? <span className="hint">· {t("admin.you")}</span> : null}
                </div>
                <div className="hint">
                  {u.username} · {u.role === "admin" ? t("admin.roleAdmin") : t("admin.roleMember")} ·{" "}
                  {u.active ? t("admin.active") : t("admin.inactive")}
                </div>
              </div>
              <select
                className="field field-narrow"
                aria-label={t("admin.role")}
                value={u.role}
                disabled={busy}
                onChange={(e) =>
                  void updateUser(u.id, { role: e.target.value === "admin" ? "admin" : "member" })
                }
              >
                <option value="member">{t("admin.roleMember")}</option>
                <option value="admin">{t("admin.roleAdmin")}</option>
              </select>
            </div>
            <AdminUserAiEditor
              key={`${u.id}:${u.aiBaseUrl ?? ""}:${u.aiModel ?? ""}`}
              user={u}
              busy={busy}
              onUpdate={updateUser}
            />
            <div className="row-gap">
              <button
                type="button"
                className="btn btn-compact"
                disabled={busy}
                onClick={() => void updateUser(u.id, { active: !u.active })}
              >
                {u.active ? t("admin.disable") : t("admin.enable")}
              </button>
              <button
                type="button"
                className="btn btn-compact"
                disabled={busy}
                onClick={() => resetPassword(u)}
              >
                {t("admin.resetPassword")}
              </button>
              <button
                type="button"
                className="btn btn-compact"
                disabled={busy}
                onClick={() => void updateUser(u.id, { revoke: true })}
              >
                {t("admin.revoke")}
              </button>
              <button
                type="button"
                className="btn btn-compact"
                disabled={busy}
                onClick={() => void deleteUser(u)}
              >
                {t("admin.delete")}
              </button>
            </div>
          </div>
        ))}
      </div>

      {error ? (
        <p role="alert" className="alert">
          {error}
        </p>
      ) : null}
      {status ? (
        <p role="status" className="notice">
          {status}
        </p>
      ) : null}
    </section>
  );
}
