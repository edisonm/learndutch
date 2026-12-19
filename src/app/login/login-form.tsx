"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/i18n/provider";

type LoginError = "invalid" | "inactive" | "rate" | "config" | "unavailable";

export function LoginForm() {
  const { t } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<LoginError | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: LoginError };
      if (res.ok && data.ok) {
        // A full navigation starts the app with the new session and account.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");
        return;
      }
      setError(data.error ?? (res.status === 429 ? "rate" : "invalid"));
    } catch {
      setError("unavailable");
    } finally {
      setPending(false);
    }
  }

  return (
    <form action="" onSubmit={submit} className="login-form">
      <div>
        <h1 className="login-title">{t("login.title")}</h1>
        <p className="muted">{t("login.intro")}</p>
      </div>
      <label className="login-field">
        <span>{t("login.username")}</span>
        <input
          name="username"
          autoComplete="username"
          required
          autoFocus
          className="field"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
      </label>
      <label className="login-field">
        <span>{t("login.password")}</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="field"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      {error ? (
        <p role="alert" className="login-error">
          {t(`login.${error}`)}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="login-submit">
        {pending ? t("login.signingIn") : t("login.submit")}
      </button>
      <Link href="/" className="login-guest">
        {t("login.continueGuest")}
      </Link>
    </form>
  );
}
