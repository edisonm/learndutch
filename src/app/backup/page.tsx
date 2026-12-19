"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { applySnapshot, buildBackup, parseBackup, readSnapshot } from "@/lib/backup";
import { syncNow } from "@/lib/sync";
import { deleteLegacyData, importLegacyData, legacyDataExists } from "@/lib/legacy-import";
import { useI18n } from "@/i18n/provider";
import { getCurrentUser } from "@/lib/current-user";

export default function BackupPage() {
  const { locale, setLocale, t } = useI18n();
  const [status, setStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [importingLegacy, setImportingLegacy] = useState(false);
  const [hasLegacy, setHasLegacy] = useState(false);
  const [isGuest, setIsGuest] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getCurrentUser().then((user) => {
      if (!cancelled) setIsGuest(user === null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void legacyDataExists().then((exists) => {
      if (!cancelled) setHasLegacy(exists);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function exportData() {
    const snapshot = await readSnapshot();
    const data = buildBackup(snapshot, locale);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `learndutch-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus(t("backup.exported"));
  }

  async function importData(file: File) {
    try {
      const snapshot = parseBackup(JSON.parse(await file.text()));
      if (!snapshot) throw new Error(t("backup.invalidFile"));
      await applySnapshot(snapshot);
      if (snapshot.locale) setLocale(snapshot.locale);
      setStatus(t("backup.imported"));
      void syncNow().catch(() => {});
    } catch (e) {
      setStatus(e instanceof Error ? e.message : t("backup.importFailed"));
    }
  }

  async function sync() {
    setSyncing(true);
    setStatus(null);
    try {
      await syncNow();
      setStatus(t("backup.synced"));
    } catch {
      setStatus(t("backup.syncFailed"));
    } finally {
      setSyncing(false);
    }
  }

  async function importLegacy() {
    setImportingLegacy(true);
    setStatus(null);
    try {
      const imported = await importLegacyData();
      if (!imported) {
        setStatus(t("backup.legacyNone"));
        setHasLegacy(false);
        return;
      }
      setStatus(t("backup.legacyImported"));
      // Remove the old database so the next person on this device cannot
      // import the same history into their own account.
      await deleteLegacyData().catch(() => {});
      setHasLegacy(false);
      void syncNow().catch(() => {});
    } catch {
      setStatus(t("backup.legacyFailed"));
    } finally {
      setImportingLegacy(false);
    }
  }

  return (
    <div className="stack stack-8">
      <h1 className="title">{t("backup.title")}</h1>
      <p className="muted">{t("backup.intro")}</p>

      {isGuest ? (
        <section className="stack stack-3 card card-lg">
          <h2 className="heading">{t("backup.guestTitle")}</h2>
          <p className="muted">{t("backup.guestIntro")}</p>
          <Link href="/login" className="btn">
            {t("nav.signIn")}
          </Link>
        </section>
      ) : null}

      {isGuest === false ? (
        <section className="stack stack-3 card card-lg">
          <h2 className="heading">{t("backup.syncTitle")}</h2>
          <p className="muted">{t("backup.syncIntro")}</p>
          <button onClick={sync} className="btn" disabled={syncing}>
            {syncing ? t("backup.syncing") : t("backup.syncNow")}
          </button>
        </section>
      ) : null}

      <section className="stack stack-3 card card-lg">
        <h2 className="heading">{t("backup.exportTitle")}</h2>
        <button onClick={exportData} className="btn-primary">
          {t("backup.download")}
        </button>
      </section>

      <section className="stack stack-3 card card-lg">
        <h2 className="heading">{t("backup.importTitle")}</h2>
        <input
          type="file"
          accept="application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) importData(file);
          }}
        />
      </section>

      {hasLegacy ? (
        <section className="stack stack-3 card card-lg">
          <h2 className="heading">{t("backup.legacyTitle")}</h2>
          <p className="muted">{t("backup.legacyIntro")}</p>
          <button onClick={importLegacy} className="btn" disabled={importingLegacy}>
            {importingLegacy ? t("backup.legacyImporting") : t("backup.legacyImport")}
          </button>
        </section>
      ) : null}

      {status && <p className="notice">{status}</p>}
    </div>
  );
}
