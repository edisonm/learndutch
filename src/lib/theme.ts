import { useEffect, useSyncExternalStore } from "react";
import { readScoped, writeScoped } from "./current-user";

/** Themes a user can pick, in the order shown in the switcher. "system"
 * follows the OS preference live via CSS. */
export const THEMES = ["light", "system", "dark"] as const;

export type Theme = (typeof THEMES)[number];

const NAME = "theme";
const LEGACY_KEY = "learndutch.theme";
const DEFAULT_THEME: Theme = "system";
const listeners = new Set<() => void>();

function isTheme(value: string | null): value is Theme {
  return (THEMES as readonly string[]).includes(value ?? "");
}

function getTheme(): Theme {
  let stored = readScoped(NAME);
  if (stored === null) {
    try {
      stored = localStorage.getItem(LEGACY_KEY);
    } catch {
      stored = null;
    }
  }
  return isTheme(stored) ? stored : DEFAULT_THEME;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function setTheme(theme: Theme) {
  writeScoped(NAME, theme);
  listeners.forEach((notify) => notify());
}

export function useTheme(): [Theme, (theme: Theme) => void] {
  const theme = useSyncExternalStore(subscribe, getTheme, () => DEFAULT_THEME);

  useEffect(() => {
    if (theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme]);

  return [theme, setTheme];
}
