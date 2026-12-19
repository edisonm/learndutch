"use client";

import { useEffect } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  // The old server middleware redirected signed-in users away from /login.
  // Static hosting has no middleware, so do the same check in the browser.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/me", { cache: "no-store" })
      .then((res) => {
        if (!cancelled && res.ok) window.location.replace("/");
      })
      .catch(() => {
        // Offline or the API is unavailable: keep the form usable.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="card card-lg login-card">
      <LoginForm />
    </section>
  );
}
