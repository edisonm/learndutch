import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "./data-dir";

/**
 * A simple per-user daily cap on AI calls. The whole company shares one LLM
 * key, so without a limit a single user can burn the quota (or the budget) for
 * everyone. Set AI_DAILY_LIMIT=0 to disable.
 */
export const DEFAULT_DAILY_LIMIT = 100;

export function dailyLimit(): number {
  const raw = Number(process.env.AI_DAILY_LIMIT);
  return Number.isInteger(raw) && raw >= 0 ? raw : DEFAULT_DAILY_LIMIT;
}

type UsageFile = { version: number; day: string; counts: Record<string, number> };

function usageFile(): string {
  return path.join(dataDir(), "ai-usage.json");
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

async function readUsage(): Promise<UsageFile> {
  const day = today();
  try {
    const parsed = JSON.parse(await readFile(usageFile(), "utf8")) as Partial<UsageFile>;
    if (parsed.day === day && parsed.counts && typeof parsed.counts === "object") {
      return { version: 1, day, counts: parsed.counts as Record<string, number> };
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  // A new day starts from zero, which also prunes yesterday's entries.
  return { version: 1, day, counts: {} };
}

let queue: Promise<unknown> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export type QuotaResult = { allowed: true; remaining: number } | { allowed: false; limit: number };

/**
 * Reserves one AI call for the user. The count is written before the call so
 * concurrent requests cannot exceed the limit; a failed call still costs one
 * unit, which is acceptable for a soft quota.
 */
export async function consumeQuota(userId: string): Promise<QuotaResult> {
  const limit = dailyLimit();
  if (limit === 0) return { allowed: true, remaining: Number.POSITIVE_INFINITY };

  return serialize(async () => {
    const usage = await readUsage();
    const used = usage.counts[userId] ?? 0;
    if (used >= limit) return { allowed: false as const, limit };

    usage.counts[userId] = used + 1;
    await mkdir(dataDir(), { recursive: true });
    const file = usageFile();
    const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(temp, JSON.stringify(usage), { encoding: "utf8", mode: 0o600 });
    await rename(temp, file);
    return { allowed: true as const, remaining: limit - used - 1 };
  });
}

export async function quotaExceededResponse(): Promise<Response> {
  return Response.json(
    {
      error: `Daily AI limit reached (${dailyLimit()} calls). It resets at midnight.`,
    },
    { status: 429 },
  );
}
