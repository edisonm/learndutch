import type { Localized } from "@/i18n/locales";
import type { BandId, CefrLevel } from "./types";

export type Band = {
  id: BandId;
  from: CefrLevel;
  to: CefrLevel;
  title: Localized<string>;
  description: Localized<string>;
};

export const bands: Band[] = [
  {
    id: "a0-a1",
    from: "A1",
    to: "A1",
    title: {
      en: "A1 · First steps",
      es: "A1 · Primeros pasos",
      nl: "A1 · Eerste stappen",
    },
    description: {
      en: "Your very first words in Dutch: greetings, numbers, family and everyday phrases.",
      es: "Tus primeras palabras en neerlandés: saludos, números, familia y frases cotidianas.",
      nl: "Je allereerste Nederlandse woorden: groeten, getallen, familie en dagelijkse zinnen.",
    },
  },
  {
    id: "a1-a2",
    from: "A1",
    to: "A2",
    title: {
      en: "A1 → A2 · Everyday basics",
      es: "A1 → A2 · Lo básico del día a día",
      nl: "A1 → A2 · Basis voor elke dag",
    },
    description: {
      en: "Survive daily life in Dutch: introductions, shopping, transport, health and simple administration.",
      es: "Desenvuélvete en la vida diaria en neerlandés: presentaciones, compras, transporte, salud y trámites sencillos.",
      nl: "Red je in het dagelijks leven: kennismaken, boodschappen, vervoer, gezondheid en eenvoudige administratie.",
    },
  },
  {
    id: "a2-b1",
    from: "A2",
    to: "B1",
    title: {
      en: "A2 → B1 · Independent use",
      es: "A2 → B1 · Uso independiente",
      nl: "A2 → B1 · Zelfstandig gebruik",
    },
    description: {
      en: "Handle longer conversations, explain your background, and deal with work, study and bureaucracy.",
      es: "Maneja conversaciones más largas, explica tu trayectoria y resuelve trabajo, estudios y burocracia.",
      nl: "Voer langere gesprekken, vertel over je achtergrond en regel werk, studie en administratie.",
    },
  },
  {
    id: "b1-b2",
    from: "B1",
    to: "B2",
    title: {
      en: "B1 → B2 · Confident discussion",
      es: "B1 → B2 · Debate con confianza",
      nl: "B1 → B2 · Zelfverzekerd discussiëren",
    },
    description: {
      en: "Discuss news, culture, policy and science, and defend an opinion with nuance.",
      es: "Debate sobre actualidad, cultura, política y ciencia, y defiende una opinión con matices.",
      nl: "Praat over nieuws, cultuur, beleid en wetenschap, en verdedig een genuanceerde mening.",
    },
  },
];

export function bandById(id: BandId): Band | undefined {
  return bands.find((band) => band.id === id);
}
