import type { CefrLevel } from "./types";

export type Auxiliary = "hebben" | "zijn";

export type Verb = {
  infinitive: string;
  past: string[];
  pastPlural: string[];
  aux: Auxiliary[];
  participle: string;
  gloss: { en: string; es: string };
  level?: CefrLevel;
  /** Provenance marker; built-in content is original to this project. */
  source?: string;
};

const hebben: Auxiliary[] = ["hebben"];
const zijn: Auxiliary[] = ["zijn"];
const beide: Auxiliary[] = ["hebben", "zijn"];

/**
 * Built-in irregular verb list.
 *
 * Selection and ordering are original to this project: the verbs are grouped
 * by target level and then alphabetically, not copied from any textbook
 * appendix. Forms can be checked against open dictionaries such as Wiktionary.
 */
export const verbs: Verb[] = [
  // A1
  { infinitive: "beginnen", past: ["begon"], pastPlural: ["begonnen"], aux: zijn, participle: "begonnen", gloss: { en: "to begin", es: "empezar" }, level: "A1", source: "original" },
  { infinitive: "blijven", past: ["bleef"], pastPlural: ["bleven"], aux: zijn, participle: "gebleven", gloss: { en: "to stay", es: "quedarse" }, level: "A1", source: "original" },
  { infinitive: "brengen", past: ["bracht"], pastPlural: ["brachten"], aux: hebben, participle: "gebracht", gloss: { en: "to bring", es: "traer" }, level: "A1", source: "original" },
  { infinitive: "denken", past: ["dacht"], pastPlural: ["dachten"], aux: hebben, participle: "gedacht", gloss: { en: "to think", es: "pensar" }, level: "A1", source: "original" },
  { infinitive: "doen", past: ["deed"], pastPlural: ["deden"], aux: hebben, participle: "gedaan", gloss: { en: "to do", es: "hacer" }, level: "A1", source: "original" },
  { infinitive: "drinken", past: ["dronk"], pastPlural: ["dronken"], aux: hebben, participle: "gedronken", gloss: { en: "to drink", es: "beber" }, level: "A1", source: "original" },
  { infinitive: "eten", past: ["at"], pastPlural: ["aten"], aux: hebben, participle: "gegeten", gloss: { en: "to eat", es: "comer" }, level: "A1", source: "original" },
  { infinitive: "gaan", past: ["ging"], pastPlural: ["gingen"], aux: zijn, participle: "gegaan", gloss: { en: "to go", es: "ir" }, level: "A1", source: "original" },
  { infinitive: "geven", past: ["gaf"], pastPlural: ["gaven"], aux: hebben, participle: "gegeven", gloss: { en: "to give", es: "dar" }, level: "A1", source: "original" },
  { infinitive: "hebben", past: ["had"], pastPlural: ["hadden"], aux: hebben, participle: "gehad", gloss: { en: "to have", es: "tener" }, level: "A1", source: "original" },
  { infinitive: "helpen", past: ["hielp"], pastPlural: ["hielpen"], aux: hebben, participle: "geholpen", gloss: { en: "to help", es: "ayudar" }, level: "A1", source: "original" },
  { infinitive: "komen", past: ["kwam"], pastPlural: ["kwamen"], aux: zijn, participle: "gekomen", gloss: { en: "to come", es: "venir" }, level: "A1", source: "original" },
  { infinitive: "kopen", past: ["kocht"], pastPlural: ["kochten"], aux: hebben, participle: "gekocht", gloss: { en: "to buy", es: "comprar" }, level: "A1", source: "original" },
  { infinitive: "kunnen", past: ["kon"], pastPlural: ["konden"], aux: hebben, participle: "gekund", gloss: { en: "to be able to", es: "poder" }, level: "A1", source: "original" },
  { infinitive: "lezen", past: ["las"], pastPlural: ["lazen"], aux: hebben, participle: "gelezen", gloss: { en: "to read", es: "leer" }, level: "A1", source: "original" },
  { infinitive: "liggen", past: ["lag"], pastPlural: ["lagen"], aux: hebben, participle: "gelegen", gloss: { en: "to lie", es: "estar tumbado" }, level: "A1", source: "original" },
  { infinitive: "lopen", past: ["liep"], pastPlural: ["liepen"], aux: beide, participle: "gelopen", gloss: { en: "to walk", es: "caminar" }, level: "A1", source: "original" },
  { infinitive: "mogen", past: ["mocht"], pastPlural: ["mochten"], aux: hebben, participle: "gemogen", gloss: { en: "to be allowed to", es: "poder (permiso)" }, level: "A1", source: "original" },
  { infinitive: "moeten", past: ["moest"], pastPlural: ["moesten"], aux: hebben, participle: "gemoeten", gloss: { en: "to have to", es: "tener que" }, level: "A1", source: "original" },
  { infinitive: "nemen", past: ["nam"], pastPlural: ["namen"], aux: hebben, participle: "genomen", gloss: { en: "to take", es: "tomar" }, level: "A1", source: "original" },
  { infinitive: "schrijven", past: ["schreef"], pastPlural: ["schreven"], aux: hebben, participle: "geschreven", gloss: { en: "to write", es: "escribir" }, level: "A1", source: "original" },
  { infinitive: "slapen", past: ["sliep"], pastPlural: ["sliepen"], aux: hebben, participle: "geslapen", gloss: { en: "to sleep", es: "dormir" }, level: "A1", source: "original" },
  { infinitive: "spreken", past: ["sprak"], pastPlural: ["spraken"], aux: hebben, participle: "gesproken", gloss: { en: "to speak", es: "hablar" }, level: "A1", source: "original" },
  { infinitive: "staan", past: ["stond"], pastPlural: ["stonden"], aux: hebben, participle: "gestaan", gloss: { en: "to stand", es: "estar de pie" }, level: "A1", source: "original" },
  { infinitive: "vinden", past: ["vond"], pastPlural: ["vonden"], aux: hebben, participle: "gevonden", gloss: { en: "to find", es: "encontrar" }, level: "A1", source: "original" },
  { infinitive: "willen", past: ["wilde", "wou"], pastPlural: ["wilden", "wouden"], aux: hebben, participle: "gewild", gloss: { en: "to want", es: "querer" }, level: "A1", source: "original" },
  { infinitive: "weten", past: ["wist"], pastPlural: ["wisten"], aux: hebben, participle: "geweten", gloss: { en: "to know", es: "saber" }, level: "A1", source: "original" },
  { infinitive: "worden", past: ["werd"], pastPlural: ["werden"], aux: zijn, participle: "geworden", gloss: { en: "to become", es: "llegar a ser" }, level: "A1", source: "original" },
  { infinitive: "zeggen", past: ["zei"], pastPlural: ["zeiden"], aux: hebben, participle: "gezegd", gloss: { en: "to say", es: "decir" }, level: "A1", source: "original" },
  { infinitive: "zien", past: ["zag"], pastPlural: ["zagen"], aux: hebben, participle: "gezien", gloss: { en: "to see", es: "ver" }, level: "A1", source: "original" },
  { infinitive: "zijn", past: ["was"], pastPlural: ["waren"], aux: zijn, participle: "geweest", gloss: { en: "to be", es: "ser / estar" }, level: "A1", source: "original" },
  { infinitive: "zitten", past: ["zat"], pastPlural: ["zaten"], aux: hebben, participle: "gezeten", gloss: { en: "to sit", es: "estar sentado" }, level: "A1", source: "original" },
  { infinitive: "zoeken", past: ["zocht"], pastPlural: ["zochten"], aux: hebben, participle: "gezocht", gloss: { en: "to look for", es: "buscar" }, level: "A1", source: "original" },

  // A2
  { infinitive: "begrijpen", past: ["begreep"], pastPlural: ["begrepen"], aux: hebben, participle: "begrepen", gloss: { en: "to understand", es: "entender" }, level: "A2", source: "original" },
  { infinitive: "beschrijven", past: ["beschreef"], pastPlural: ["beschreven"], aux: hebben, participle: "beschreven", gloss: { en: "to describe", es: "describir" }, level: "A2", source: "original" },
  { infinitive: "besluiten", past: ["besloot"], pastPlural: ["besloten"], aux: hebben, participle: "besloten", gloss: { en: "to decide", es: "decidir" }, level: "A2", source: "original" },
  { infinitive: "bieden", past: ["bood"], pastPlural: ["boden"], aux: hebben, participle: "geboden", gloss: { en: "to offer", es: "ofrecer" }, level: "A2", source: "original" },
  { infinitive: "breken", past: ["brak"], pastPlural: ["braken"], aux: hebben, participle: "gebroken", gloss: { en: "to break", es: "romper" }, level: "A2", source: "original" },
  { infinitive: "dragen", past: ["droeg"], pastPlural: ["droegen"], aux: hebben, participle: "gedragen", gloss: { en: "to carry / wear", es: "llevar" }, level: "A2", source: "original" },
  { infinitive: "genieten", past: ["genoot"], pastPlural: ["genoten"], aux: hebben, participle: "genoten", gloss: { en: "to enjoy", es: "disfrutar" }, level: "A2", source: "original" },
  { infinitive: "kiezen", past: ["koos"], pastPlural: ["kozen"], aux: hebben, participle: "gekozen", gloss: { en: "to choose", es: "elegir" }, level: "A2", source: "original" },
  { infinitive: "ontvangen", past: ["ontving"], pastPlural: ["ontvingen"], aux: hebben, participle: "ontvangen", gloss: { en: "to receive", es: "recibir" }, level: "A2", source: "original" },
  { infinitive: "rijden", past: ["reed"], pastPlural: ["reden"], aux: beide, participle: "gereden", gloss: { en: "to drive / ride", es: "conducir" }, level: "A2", source: "original" },
  { infinitive: "sluiten", past: ["sloot"], pastPlural: ["sloten"], aux: hebben, participle: "gesloten", gloss: { en: "to close", es: "cerrar" }, level: "A2", source: "original" },
  { infinitive: "snijden", past: ["sneed"], pastPlural: ["sneden"], aux: hebben, participle: "gesneden", gloss: { en: "to cut", es: "cortar" }, level: "A2", source: "original" },
  { infinitive: "trekken", past: ["trok"], pastPlural: ["trokken"], aux: hebben, participle: "getrokken", gloss: { en: "to pull", es: "tirar" }, level: "A2", source: "original" },
  { infinitive: "vallen", past: ["viel"], pastPlural: ["vielen"], aux: zijn, participle: "gevallen", gloss: { en: "to fall", es: "caer" }, level: "A2", source: "original" },
  { infinitive: "vangen", past: ["ving"], pastPlural: ["vingen"], aux: hebben, participle: "gevangen", gloss: { en: "to catch", es: "atrapar" }, level: "A2", source: "original" },
  { infinitive: "verbieden", past: ["verbood"], pastPlural: ["verboden"], aux: hebben, participle: "verboden", gloss: { en: "to forbid", es: "prohibir" }, level: "A2", source: "original" },
  { infinitive: "vergeten", past: ["vergat"], pastPlural: ["vergaten"], aux: hebben, participle: "vergeten", gloss: { en: "to forget", es: "olvidar" }, level: "A2", source: "original" },
  { infinitive: "verkopen", past: ["verkocht"], pastPlural: ["verkochten"], aux: hebben, participle: "verkocht", gloss: { en: "to sell", es: "vender" }, level: "A2", source: "original" },
  { infinitive: "verliezen", past: ["verloor"], pastPlural: ["verloren"], aux: hebben, participle: "verloren", gloss: { en: "to lose", es: "perder" }, level: "A2", source: "original" },
  { infinitive: "vertrekken", past: ["vertrok"], pastPlural: ["vertrokken"], aux: zijn, participle: "vertrokken", gloss: { en: "to depart", es: "partir" }, level: "A2", source: "original" },
  { infinitive: "vliegen", past: ["vloog"], pastPlural: ["vlogen"], aux: zijn, participle: "gevlogen", gloss: { en: "to fly", es: "volar" }, level: "A2", source: "original" },
  { infinitive: "vragen", past: ["vroeg"], pastPlural: ["vroegen"], aux: hebben, participle: "gevraagd", gloss: { en: "to ask", es: "preguntar" }, level: "A2", source: "original" },
  { infinitive: "wassen", past: ["waste"], pastPlural: ["wasten"], aux: hebben, participle: "gewassen", gloss: { en: "to wash", es: "lavar" }, level: "A2", source: "original" },
  { infinitive: "winnen", past: ["won"], pastPlural: ["wonnen"], aux: hebben, participle: "gewonnen", gloss: { en: "to win", es: "ganar" }, level: "A2", source: "original" },
  { infinitive: "zingen", past: ["zong"], pastPlural: ["zongen"], aux: hebben, participle: "gezongen", gloss: { en: "to sing", es: "cantar" }, level: "A2", source: "original" },
];
