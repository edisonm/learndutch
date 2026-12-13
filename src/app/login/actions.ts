"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authenticate } from "@/lib/server/auth-provider";
import { clearFailures, isRateLimited, recordFailure } from "@/lib/server/rate-limit";
import { recordLogin } from "@/lib/server/users";
import { startSession } from "@/lib/server/session-cookie";

export type LoginState = { error: "invalid" | "inactive" | "rate" | "config" | "unavailable" } | null;

function clientIp(forwardedFor: string | null): string {
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const ip = clientIp((await headers()).get("x-forwarded-for"));
  const now = Date.now();

  if (!process.env.AUTH_SECRET) return { error: "config" };
  if (!username || password.length > 200) return { error: "invalid" };

  // Limit per IP and per account so one noisy client cannot lock out everyone,
  // and a distributed attacker cannot grind a single account.
  const ipKey = `ip:${ip}`;
  const userKey = `user:${username.toLowerCase()}`;
  if (isRateLimited(ipKey, now) || isRateLimited(userKey, now)) return { error: "rate" };

  const outcome = await authenticate(username, password);

  if (!outcome.ok) {
    if (outcome.reason === "inactive") return { error: "inactive" };
    if (outcome.reason === "config") return { error: "config" };
    // A directory outage is not a wrong password: do not count it as a
    // failure, otherwise a brief LDAP hiccup would lock out every user.
    if (outcome.reason === "unavailable") return { error: "unavailable" };

    recordFailure(ipKey, now);
    recordFailure(userKey, now);
    return { error: "invalid" };
  }

  clearFailures(ipKey);
  clearFailures(userKey);

  await startSession(outcome.user.id, outcome.user.sessionVersion);
  // Login must not fail just because the lastLoginAt write failed.
  await recordLogin(outcome.user.id).catch(() => {});

  redirect("/");
}
