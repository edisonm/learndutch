"use client";

import { SerwistProvider } from "@serwist/next/react";
import type { ReactNode } from "react";

/**
 * Registers the service worker on every app route, including guest mode and
 * the login page. The app no longer has server-side auth redirects, so the
 * worker can safely precache and serve the app shell offline.
 */
export function PwaProvider({ children }: { children: ReactNode }) {
  return (
    <SerwistProvider
      swUrl="/sw.js"
      disable={process.env.NODE_ENV === "development"}
    >
      {children}
    </SerwistProvider>
  );
}
