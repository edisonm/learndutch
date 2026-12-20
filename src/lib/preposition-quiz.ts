import { prepositions, type PrepositionCombination } from "@/content/prepositions";

export type PrepositionExercise = {
  prompt: string;
  accepted: string[];
  translation?: { en: string; es: string };
};

export type GeneratedPrepositionSentence = {
  combination: string;
  prompt: string;
  answer: string;
};

export function buildPrepositionPool(items: PrepositionCombination[]): PrepositionExercise[] {
  return items.flatMap((item) =>
    item.sentences.map((sentence) => ({
      prompt: sentence.prompt,
      accepted: sentence.accepted,
      translation: sentence.translation,
    })),
  );
}

export function buildGeneratedPool(sentences: GeneratedPrepositionSentence[]): PrepositionExercise[] {
  return sentences.map((sentence) => {
    const combination = prepositions.find((item) => item.combination === sentence.combination);
    return {
      prompt: sentence.prompt,
      accepted: combination ? combination.prepositions : [sentence.answer],
    };
  });
}

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createRound(pool: PrepositionExercise[], size: number): PrepositionExercise[] {
  return shuffle(pool).slice(0, size);
}

export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase();
}

export function correctAnswer(exercise: PrepositionExercise, value: string): string | null {
  const normalized = normalizeAnswer(value);
  return exercise.accepted.find((answer) => normalizeAnswer(answer) === normalized) ?? null;
}

export function canonicalAnswer(exercise: PrepositionExercise, value: string): string {
  return correctAnswer(exercise, value) ?? exercise.accepted[0] ?? value.trim();
}

export function completePrompt(prompt: string, answer: string): string {
  return prompt.includes("___") ? prompt.replace("___", () => answer) : prompt;
}
