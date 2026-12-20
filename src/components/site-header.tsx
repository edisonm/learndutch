"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/locales";
import { type MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/provider";
import { getCurrentUser, type CurrentUser } from "@/lib/current-user";
import { isLoginPath } from "@/lib/paths";
import { THEMES, useTheme, type Theme } from "@/lib/theme";
import { LogoutLink } from "./logout-link";
import { MoonIcon, ScreenIcon, SunIcon } from "./theme-icons";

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
  { href: "/settings", label: "nav.settings" },
];

const localeFlags: Record<Locale, string> = {
  en: "🇬🇧",
  es: "🇪🇸",
  nl: "🇳🇱",
};

const themeOptions: Record<
  Theme,
  { label: MessageKey; Icon: typeof SunIcon }
> = {
  light: { label: "theme.light", Icon: SunIcon },
  system: { label: "theme.system", Icon: ScreenIcon },
  dark: { label: "theme.dark", Icon: MoonIcon },
};

export function SiteHeader() {
  const { locale, setLocale, t } = useI18n();
  const [theme, setTheme] = useTheme();
  const pathname = usePathname();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [userLoaded, setUserLoaded] = useState(false);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const isLogin = isLoginPath(pathname);
  const menuOpen = menuPath === pathname;

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuPath(null);
        menuButtonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuPath(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (isLogin) return;
    let cancelled = false;
    void getCurrentUser().then((next) => {
      if (cancelled) return;
      setUser(next);
      setUserLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [isLogin]);

  return (
    <header className="site-header" ref={headerRef}>
      <nav className="nav">
        {!isLogin && (
          <button
            ref={menuButtonRef}
            type="button"
            className="nav-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="site-nav-panel"
            aria-label={t("nav.menu")}
            title={t("nav.menu")}
            onClick={() => setMenuPath(menuOpen ? null : pathname)}
          >
            <span aria-hidden="true">{menuOpen ? "✕" : "☰"}</span>
          </button>
        )}
        <span className="brand">learndutch</span>
        {!isLogin && (
          <div id="site-nav-panel" className={`nav-panel${menuOpen ? " is-open" : ""}`}>
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="nav-link"
                onClick={() => setMenuPath(null)}
              >
                {t(l.label)}
              </Link>
            ))}
            <div className="nav-user">
              {user ? (
                <>
                  <span className="nav-username">{user.displayName}</span>
                  <LogoutLink />
                </>
              ) : userLoaded ? (
                <>
                  <span className="nav-guest">{t("nav.guest")}</span>
                  <Link
                    href="/login"
                    className="nav-link"
                    onClick={() => setMenuPath(null)}
                  >
                    {t("nav.signIn")}
                  </Link>
                </>
              ) : null}
            </div>
          </div>
        )}
        <div
          className="theme-switcher"
          role="group"
          aria-label={t("theme.label")}
        >
          {THEMES.map((value) => {
            const { label, Icon } = themeOptions[value];
            return (
              <button
                key={value}
                type="button"
                className="theme-option"
                onClick={() => setTheme(value)}
                aria-pressed={theme === value}
                aria-label={t(label)}
                title={t(label)}
              >
                <Icon />
              </button>
            );
          })}
        </div>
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
