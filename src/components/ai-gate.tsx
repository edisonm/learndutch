"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/provider";
import { useAiAccess } from "@/lib/ai-settings";

/** Notice shown on AI pages when the current deployment/key state cannot call AI. */
export function AiGate() {
  const { t } = useI18n();
  const access = useAiAccess();
  if (access.enabled || access.reason === "unknown") return null;
  return (
    <p className="alert">
      {access.reason === "needs-key"
        ? t("ai.needKey")
        : access.reason === "signin"
          ? t("ai.needSignIn")
          : t("ai.disabled")}{" "}
      {access.reason === "needs-key" ? (
        <Link href="/settings">{t("ai.openSettings")}</Link>
      ) : access.reason === "signin" ? (
        <Link href="/login">{t("nav.signIn")}</Link>
      ) : null}
    </p>
  );
}
