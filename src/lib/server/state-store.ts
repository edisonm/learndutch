import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  emptySnapshot,
  sanitizeSnapshot,
  type Snapshot,
} from "@/lib/snapshot";
import { dataDir } from "./data-dir";

const STORE_VERSION = 1;

export type StoredState = {
  version: number;
  rev: number;
  updatedAt: string | null;
  data: Snapshot;
};

function fileFor(userId: string): string {
  // User ids are generated from a restricted charset, so this is defence in
  // depth against path traversal and against two names mapping to one file.
  const safe = userId.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "_") || "default";
  return path.join(dataDir(), `state-${safe}.json`);
}

async function readState(user: string): Promise<StoredState> {
  try {
    const raw = await readFile(fileFor(user), "utf8");
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    const data = sanitizeSnapshot(parsed.data);
    if (data && typeof parsed.rev === "number" && Number.isInteger(parsed.rev)) {
      return {
        version: STORE_VERSION,
        rev: parsed.rev,
        updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
        data,
      };
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  return { version: STORE_VERSION, rev: 0, updatedAt: null, data: emptySnapshot() };
}

async function writeAtomic(file: string, state: StoredState): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temp, JSON.stringify(state), { encoding: "utf8", mode: 0o600 });
  await rename(temp, file);
}

// Writes are serialised so two requests cannot interleave read-modify-write.
let writeQueue: Promise<unknown> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export async function getState(user: string): Promise<StoredState> {
  return readState(user);
}

export async function putState(
  user: string,
  baseRev: number,
  data: Snapshot,
): Promise<{ ok: true; rev: number; updatedAt: string } | { ok: false; state: StoredState }> {
  return serialize(async () => {
    const current = await readState(user);
    if (current.rev !== baseRev) return { ok: false as const, state: current };

    const updatedAt = new Date().toISOString();
    const next: StoredState = {
      version: STORE_VERSION,
      rev: current.rev + 1,
      updatedAt,
      data,
    };
    await writeAtomic(fileFor(user), next);
    return { ok: true as const, rev: next.rev, updatedAt };
  });
}

/** Removes a user's synced progress, e.g. when offboarding or deleting an account. */
export async function deleteState(user: string): Promise<boolean> {
  return serialize(async () => {
    try {
      await unlink(fileFor(user));
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
      throw error;
    }
  });
}
