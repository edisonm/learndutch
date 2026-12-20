"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AboutCard } from "@/components/about-card";
import { AdminUsersCard } from "@/components/admin-users-card";
import { AiSettingsCard } from "@/components/ai-settings-card";
import { useI18n } from "@/i18n/provider";
import { getCurrentUser, type CurrentUser } from "@/lib/current-user";

export default function SettingsPage() {
  const { t } = useI18n();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getCurrentUser().then((next) => {
      if (cancelled) return;
      setUser(next);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="stack stack-8">
      <h1 className="title">{t("settings.title")}</h1>
      {loaded && !user ? (
        <p className="notice">
          {t("settings.guestIntro")} <Link href="/login">{t("nav.signIn")}</Link>
        </p>
      ) : null}
      <AiSettingsCard />
      {user?.role === "admin" ? <AdminUsersCard currentUserId={user.id} /> : null}
      <AboutCard />
    </div>
  );
}
