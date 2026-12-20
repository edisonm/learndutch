"use client";

import { useI18n } from "@/i18n/provider";

export const SOURCE_REPO_URL = "https://github.com/edisonm/learndutch";

export function AboutCard() {
  const { t } = useI18n();

  return (
    <section className="stack stack-4 card card-lg">
      <div>
        <h2 className="heading">{t("settings.aboutTitle")}</h2>
        <p className="muted">{t("settings.aboutIntro")}</p>
      </div>
      <div className="row">
        <a
          className="btn"
          href={SOURCE_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("settings.sourceCode")}
        </a>
      </div>
    </section>
  );
}
