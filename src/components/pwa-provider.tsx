"use client";

import { SerwistProvider } from "@serwist/next/react";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { isLoginPath } from "@/lib/paths";

/**
 * Registers the service worker only on authenticated pages. The login page is
 * deliberately excluded: the service worker precaches the app routes, and
 * those requests would be redirected to the login page before the user signs
 * in. Any worker/cache left over from an authenticated session is removed on
 * the login page so it cannot interfere with signing in.
 */
export function PwaProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const onLogin = isLoginPath(pathname);

  useEffect(() => {
    if (!onLogin) return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    let cancelled = false;
    void (async () => {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
        if (cancelled) return;
        if (typeof caches !== "undefined") {
          const keys = await caches.keys();
          await Promise.all(keys.map((key) => caches.delete(key)));
        }
      } catch {
        // Best effort: login still works even if cleanup is unavailable.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onLogin]);

  if (onLogin) return <>{children}</>;

  return (
    <SerwistProvider
      swUrl="/sw.js"
      disable={process.env.NODE_ENV === "development"}
    >
      {children}
    </SerwistProvider>
  );
}
