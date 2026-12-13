import type { VocabCard } from "@/content/vocab";
import type { Locale } from "@/i18n/locales";

export type DictationResult = {
  words: { word: string; ok: boolean }[];
  correct: boolean;
};

export type ChooseQuestion = {
  word: VocabCard;
  options: string[];
  answer: number;
};

const MIN_SENTENCE_LENGTH = 10;
const MAX_SENTENCE_LENGTH = 140;
const DISTRACTOR_COUNT = 3;

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= MIN_SENTENCE_LENGTH && s.length <= MAX_SENTENCE_LENGTH);
}

export function unitSentences(words: VocabCard[], readingTexts: string[], count: number): string[] {
  const examples = words.flatMap((w) => (w.example ? [w.example] : []));
  const fromReadings = readingTexts.flatMap(splitSentences);
  return shuffle([...new Set([...examples, ...fromReadings])]).slice(0, count);
}

export function normalize(text: string): string[] {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}'\s-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function compareDictation(target: string, answer: string): DictationResult {
  const t = normalize(target);
  const a = normalize(answer);
  const n = t.length;
  const m = a.length;

  const lcs = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = t[i] === a[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const matched = new Array<boolean>(n).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (t[i] === a[j]) {
      matched[i] = true;
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }

  const words = t.map((word, k) => ({ word, ok: matched[k] }));
  return { words, correct: n === m && words.every((w) => w.ok) };
}

export function buildChooseQuestions(
  words: VocabCard[],
  pool: VocabCard[],
  locale: Locale,
  count: number,
): ChooseQuestion[] {
  return shuffle(words)
    .slice(0, count)
    .map((word) => {
      const gloss = word.gloss[locale];
      const distractors = [
        ...new Set(
          shuffle(pool.filter((v) => v.id !== word.id && v.gloss[locale] !== gloss)).map((v) => v.gloss[locale]),
        ),
      ].slice(0, DISTRACTOR_COUNT);
      const options = shuffle([gloss, ...distractors]);
      return { word, options, answer: options.indexOf(gloss) };
    });
}
