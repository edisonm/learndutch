"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { syncNow } from "@/lib/sync";
import { getCurrentUser } from "@/lib/current-user";
import { retryIntranetKey } from "@/lib/intranet-key";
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
 * anything is read or written. Without a session the app opens in guest mode:
 * the guest database is local-only and sync becomes a no-op.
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
        // Guest mode: keep the app usable with the local guest database.
        return true;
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
    const onOnline = () => {
      retryIntranetKey();
      run();
    };

    window.addEventListener("focus", run);
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", run);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pathname, onLogin]);

  if (!onLogin && !ready) return null;
  return children;
}
