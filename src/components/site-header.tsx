"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/locales";
import { type MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/provider";
import { getCurrentUser, type CurrentUser } from "@/lib/current-user";
import { useResolvedTheme } from "@/lib/theme";
import { LogoutLink } from "./logout-link";

const links: { href: string; label: MessageKey }[] = [
  { href: "/", label: "nav.dashboard" },
  { href: "/flashcards", label: "nav.flashcards" },
  { href: "/grammar", label: "nav.grammar" },
  { href: "/reading", label: "nav.reading" },
  { href: "/quiz", label: "nav.quiz" },
  { href: "/verbs", label: "nav.verbs" },
  { href: "/prepositions", label: "nav.prepositions" },
  { href: "/writing", label: "nav.writing" },
  { href: "/chat", label: "nav.conversation" },
  { href: "/listening", label: "nav.listening" },
  { href: "/speaking", label: "nav.speaking" },
  { href: "/lists", label: "nav.lists" },
  { href: "/backup", label: "nav.backup" },
];

const localeFlags: Record<Locale, string> = {
  en: "🇬🇧",
  es: "🇪🇸",
  nl: "🇳🇱",
};

export function SiteHeader() {
  const { locale, setLocale, t } = useI18n();
  const [theme, setTheme] = useResolvedTheme();
  const pathname = usePathname();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const isLogin = pathname === "/login";

  useEffect(() => {
    if (isLogin) return;
    let cancelled = false;
    void getCurrentUser().then((next) => {
      if (!cancelled) setUser(next);
    });
    return () => {
      cancelled = true;
    };
  }, [isLogin]);

  return (
    <header className="site-header">
      <nav className="nav">
        <span className="brand">learndutch</span>
        {!isLogin &&
          links.map((l) => (
            <Link key={l.href} href={l.href} className="nav-link">
              {t(l.label)}
            </Link>
          ))}
        {!isLogin && (
          <div className="nav-user">
            {user ? <span className="nav-username">{user.displayName}</span> : null}
            <LogoutLink />
          </div>
        )}
        <button
          type="button"
          className="theme-icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label={t("theme.toggle")}
          title={t("theme.toggle")}
        >
          {theme === "dark" ? "☾" : "️☼"}
        </button>
        <div
          className="locale-switcher"
          role="group"
          aria-label={t("nav.language")}
        >
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              className="locale-flag"
              onClick={() => setLocale(l)}
              aria-pressed={locale === l}
              aria-label={LOCALE_NAMES[l]}
              title={LOCALE_NAMES[l]}
            >
              {localeFlags[l]}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}
