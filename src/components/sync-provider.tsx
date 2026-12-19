"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { syncNow } from "@/lib/sync";
import { getCurrentUser } from "@/lib/current-user";
import { isLoginPath } from "@/lib/paths";

const INITIAL_SYNC_TIMEOUT_MS = 1500;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Restores the server copy before the page first renders (with a short cap so
 * an unreachable server never blocks the app), then keeps syncing in the
 * background on focus, tab visibility, navigation and local mutations.
 *
 * The account is resolved first so the per-user database is selected before
 * anything is read or written. If the session is gone the sync redirects to
 * /login and nothing from the previous account is rendered.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const onLogin = isLoginPath(pathname);
  const [ready, setReady] = useState(false);
  const initialised = useRef(false);

  useEffect(() => {
    if (onLogin) return;
    if (initialised.current) return;
    initialised.current = true;

    const run = async (): Promise<boolean> => {
      const user = await getCurrentUser();
      if (!user) {
        // No session and no offline marker: send the user to the login page
        // instead of rendering a possibly foreign database.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/login");
        return false;
      }
      // Do not make an offline cold start wait for a request that cannot succeed.
      if (typeof navigator !== "undefined" && !navigator.onLine) return true;
      await Promise.race([syncNow().catch(() => {}), delay(INITIAL_SYNC_TIMEOUT_MS)]);
      return true;
    };

    void run().then((proceed) => {
      if (proceed) setReady(true);
    });
  }, [pathname, onLogin]);

  useEffect(() => {
    if (onLogin) return;

    const run = () => {
      // Offline, the request can only fail; wait for the next online/focus event.
      if (!navigator.onLine) return;
      void syncNow().catch(() => {});
    };
    run();

    const onVisibility = () => {
      if (document.visibilityState === "visible") run();
    };

    window.addEventListener("focus", run);
    window.addEventListener("online", run);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", run);
      window.removeEventListener("online", run);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pathname, onLogin]);

  if (!onLogin && !ready) return null;
  return children;
}
