"use client";

import { useEffect, useRef, useState } from "react";
import {
  buildListFile,
  buildVerbCsv,
  newListId,
  parseListFile,
  parseVerbCsv,
  type CustomList,
} from "@/content/custom-list";
import { deleteCustomList, getDb, loadCustomLists } from "@/lib/db";
import { scheduleSync } from "@/lib/sync";
import { useI18n } from "@/i18n/provider";

async function renameList(list: CustomList, name: string): Promise<CustomList[]> {
  const updatedAt = Date.now();
  await getDb().customLists.put({ ...list, name, updatedAt });
  scheduleSync();
  return loadCustomLists();
}

async function deleteList(id: string): Promise<CustomList[]> {
  await deleteCustomList(id);
  scheduleSync();
  return loadCustomLists();
}

export default function ListsPage() {
  const { t } = useI18n();
  const [lists, setLists] = useState<CustomList[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function reload() {
    setLists(await loadCustomLists());
  }

  useEffect(() => {
    loadCustomLists().then(setLists);
  }, []);

  async function importFile(file: File) {
    setError(null);
    setStatus(null);
    try {
      const text = await file.text();
      const baseName = file.name.replace(/\.[^.]+$/, "");
      const trimmed = text.trim();
      let parsed;
      if (/\.(csv|tsv|txt)$/i.test(file.name) && !trimmed.startsWith("{")) {
        parsed = parseVerbCsv(text, baseName);
      } else {
        parsed = parseListFile(JSON.parse(text));
      }
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
      const now = Date.now();
      const list: CustomList = {
        id: newListId(),
        name: parsed.value.name || baseName,
        kind: parsed.value.kind,
        description: parsed.value.description,
        items: parsed.value.items,
        createdAt: now,
        updatedAt: now,
      };
      await getDb().customLists.put(list);
      scheduleSync();
      await reload();
      setStatus(t("lists.imported", { name: list.name, count: list.items.length }));
    } catch {
      setError(t("lists.parseError"));
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function rename(list: CustomList) {
    const name = window.prompt(t("lists.renamePrompt"), list.name)?.trim();
    if (!name) return;
    setLists(await renameList(list, name));
  }

  async function remove(list: CustomList) {
    if (!window.confirm(t("lists.deleteConfirm", { name: list.name }))) return;
    setLists(await deleteList(list.id));
  }

  function exportList(list: CustomList, format: "json" | "csv" = "json") {
    const safeName =
      list.name.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "list";
    const blob =
      format === "csv"
        ? new Blob([buildVerbCsv(list)], { type: "text/csv" })
        : new Blob([JSON.stringify(buildListFile(list), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeName}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="stack stack-8">
      <h1 className="title">{t("lists.title")}</h1>
      <p className="muted">{t("lists.intro")}</p>
      <p className="notice muted">{t("lists.rightsWarning")}</p>

      <section className="stack stack-3 card card-lg">
        <h2 className="heading">{t("lists.importTitle")}</h2>
        <p className="hint">{t("lists.importHint")}</p>
        <input
          ref={inputRef}
          type="file"
          accept=".json,.csv,.tsv,.txt,application/json,text/csv,text/tab-separated-values"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importFile(file);
          }}
        />
      </section>

      {error && <p className="alert">{error}</p>}
      {status && <p className="notice">{status}</p>}

      <section className="stack stack-4">
        <h2 className="heading">{t("lists.yourLists")}</h2>
        {lists === null && <p className="muted">{t("common.loading")}</p>}
        {lists && lists.length === 0 && <p className="muted">{t("lists.empty")}</p>}
        <div className="stack stack-3">
          {lists?.map((list) => (
            <div key={list.id} className="card stack stack-2">
              <div className="row-top">
                <div>
                  <div className="heading">{list.name}</div>
                  <div className="hint">
                    {t(`lists.kind.${list.kind}`)} · {t("lists.items", { count: list.items.length })}
                  </div>
                </div>
              </div>
              {list.description && <p className="muted">{list.description}</p>}
              <div className="row-gap">
                <button onClick={() => rename(list)} className="btn btn-compact">
                  {t("lists.rename")}
                </button>
                <button onClick={() => exportList(list)} className="btn btn-compact">
                  {t("lists.export")}
                </button>
                {list.kind === "verbs" && (
                  <button onClick={() => exportList(list, "csv")} className="btn btn-compact">
                    {t("lists.exportCsv")}
                  </button>
                )}
                <button onClick={() => remove(list)} className="btn-text">
                  {t("lists.delete")}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
