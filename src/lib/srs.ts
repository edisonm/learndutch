import type { CardProgress } from "./db";

export type Grade = "again" | "hard" | "good" | "easy";

const DAY_MS = 86_400_000;
const AGAIN_DELAY_MS = 10 * 60_000;

export function newProgress(id: string): CardProgress {
  return { id, ease: 2.5, interval: 0, reps: 0, due: 0, lastReviewed: 0 };
}

export function schedule(p: CardProgress, grade: Grade, now = Date.now()): CardProgress {
  if (grade === "again") {
    return {
      ...p,
      ease: Math.max(1.3, p.ease - 0.2),
      reps: 0,
      interval: 0,
      due: now + AGAIN_DELAY_MS,
      lastReviewed: now,
    };
  }

  const quality = grade === "hard" ? 3 : grade === "good" ? 4 : 5;
  const ease = Math.max(1.3, p.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  const reps = p.reps + 1;
  const interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(p.interval * ease);

  return { ...p, ease, reps, interval, due: now + interval * DAY_MS, lastReviewed: now };
}
