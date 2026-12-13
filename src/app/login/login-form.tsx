"use client";

import { useActionState } from "react";
import { useI18n } from "@/i18n/provider";
import { login, type LoginState } from "./actions";

const initialState: LoginState = null;

export function LoginForm({ directory }: { directory: boolean }) {
  const { t } = useI18n();
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="login-form">
      <div>
        <h1 className="login-title">{t("login.title")}</h1>
        <p className="muted">{directory ? t("login.introDirectory") : t("login.intro")}</p>
      </div>
      <label className="login-field">
        <span>{directory ? t("login.account") : t("login.username")}</span>
        <input
          name="username"
          autoComplete="username"
          required
          autoFocus
          className="field"
          placeholder={directory ? "name@example.com" : undefined}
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
        />
      </label>
      {state?.error ? (
        <p role="alert" className="login-error">
          {t(`login.${state.error}`)}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="login-submit">
        {pending ? t("login.signingIn") : t("login.submit")}
      </button>
      {directory ? <p className="muted login-hint">{t("login.resetHint")}</p> : null}
    </form>
  );
}
