import { useEffect, useSyncExternalStore } from "react";
import { readScoped, writeScoped } from "./current-user";

/** Themes a user can actively pick. "system" is not selectable: it stays the
 * first-run default and follows the OS live via CSS. */
export const THEMES = ["dark", "light"] as const;

export type Theme = (typeof THEMES)[number] | "system";

/** A theme with "system" resolved to a concrete choice. */
export type ResolvedTheme = Exclude<Theme, "system">;

const NAME = "theme";
const LEGACY_KEY = "learndutch.theme";
const DEFAULT_THEME: Theme = "system";
const DARK_SCHEME = "(prefers-color-scheme: dark)";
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

/** Whether the OS prefers dark. `:root` defaults to dark, so that is also the
 * server-side answer. */
function getSystemDark(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia(DARK_SCHEME).matches;
}

function subscribeSystemDark(callback: () => void): () => void {
  const query = window.matchMedia(DARK_SCHEME);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

export function useTheme(): [Theme, (theme: Theme) => void] {
  const theme = useSyncExternalStore(subscribe, getTheme, () => DEFAULT_THEME);

  useEffect(() => {
    if (theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme]);

  return [theme, setTheme];
}

/** Like useTheme, but "system" is resolved to the theme the OS currently
 * prefers, so UI can show the effective mode and toggle away from it. */
export function useResolvedTheme(): [ResolvedTheme, (theme: Theme) => void] {
  const [theme, setTheme] = useTheme();
  const systemDark = useSyncExternalStore(
    subscribeSystemDark,
    getSystemDark,
    getSystemDark,
  );
  return [theme === "system" ? (systemDark ? "dark" : "light") : theme, setTheme];
}
