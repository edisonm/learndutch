"use client";

import { SerwistProvider } from "@serwist/next/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Registers the service worker only on authenticated pages. The login page is
 * deliberately excluded: the service worker precaches the app routes, and
 * those requests would be redirected to /login before the user signs in.
 */
export function PwaProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/login") return <>{children}</>;

  return (
    <SerwistProvider
      swUrl="/sw.js"
      disable={process.env.NODE_ENV === "development"}
    >
      {children}
    </SerwistProvider>
  );
}
