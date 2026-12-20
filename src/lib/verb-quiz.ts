import type { Verb } from "@/content/verbs";

export type VerbAnswer = {
  past: string;
  pastPlural: string;
  aux: "heeft" | "is" | "";
  participle: string;
};

export const emptyVerbAnswer: VerbAnswer = {
  past: "",
  pastPlural: "",
  aux: "",
  participle: "",
};

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function accepts(forms: string[], value: string): boolean {
  return forms.some((form) => normalize(form) === normalize(value));
}

export function auxWord(aux: "hebben" | "zijn"): "heeft" | "is" {
  return aux === "hebben" ? "heeft" : "is";
}

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createVerbRound(pool: Verb[], size: number): Verb[] {
  return shuffle(pool).slice(0, size);
}

export function isAnswerComplete(answer: VerbAnswer): boolean {
  return Boolean(answer.past.trim() && answer.pastPlural.trim() && answer.aux && answer.participle.trim());
}

export function isPastCorrect(verb: Verb, answer: VerbAnswer): boolean {
  return accepts(verb.past, answer.past);
}

export function isPastPluralCorrect(verb: Verb, answer: VerbAnswer): boolean {
  return accepts(verb.pastPlural, answer.pastPlural);
}

export function isAuxCorrect(verb: Verb, answer: VerbAnswer): boolean {
  const valid = verb.aux.map(auxWord);
  return answer.aux !== "" && valid.includes(answer.aux);
}

export function isParticipleCorrect(verb: Verb, answer: VerbAnswer): boolean {
  return accepts([verb.participle], answer.participle);
}

export function isVerbCorrect(verb: Verb, answer: VerbAnswer): boolean {
  return (
    isPastCorrect(verb, answer) &&
    isPastPluralCorrect(verb, answer) &&
    isAuxCorrect(verb, answer) &&
    isParticipleCorrect(verb, answer)
  );
}

export function correctPerfectum(verb: Verb): string {
  return verb.aux.map((aux) => `${auxWord(aux)} ${verb.participle}`).join(" / ");
}

export function verbSummary(verb: Verb): string {
  return `${verb.past[0]} · ${verb.pastPlural[0]} · ${correctPerfectum(verb)}`;
}
