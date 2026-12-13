import type { Localized } from "@/i18n/locales";
import type { CefrLevel } from "./types";

export type PrepositionSentence = {
  /** Dutch sentence containing a blank (___) where the preposition belongs. */
  prompt: string;
  /** Prepositions accepted for this sentence (lowercase). */
  accepted: string[];
  /** Translation of the completed sentence, shown after checking answers (not shown in the Dutch locale). */
  translation: { en: string; es: string };
};

export type PrepositionCombination = {
  id: string;
  /** The fixed combination, e.g. "wachten op". */
  combination: string;
  gloss: Localized<string>;
  /** All valid prepositions for this combination. */
  prepositions: string[];
  sentences: PrepositionSentence[];
  level?: CefrLevel;
  source?: string;
};

/**
 * Built-in fixed combinations with prepositions.
 *
 * This list is original to the project: the combinations were selected by
 * frequency and usefulness for everyday Dutch, not copied from a textbook
 * appendix. Example sentences are written for this project and can be checked
 * against open dictionaries such as Wiktionary.
 */
export const prepositions: PrepositionCombination[] = [
  {
    id: "wachten-op",
    combination: "wachten op",
    gloss: { en: "to wait for", es: "esperar", nl: "wachten op" },
    prepositions: ["op"],
    level: "A1",
    source: "original",
    sentences: [
      { prompt: "Ik wacht ___ de bus.", accepted: ["op"], translation: { en: "I am waiting for the bus.", es: "Estoy esperando el autobús." } },
      { prompt: "We hebben lang ___ een antwoord gewacht.", accepted: ["op"], translation: { en: "We waited a long time for an answer.", es: "Esperamos mucho tiempo una respuesta." } },
    ],
  },
  {
    id: "houden-van",
    combination: "houden van",
    gloss: { en: "to love", es: "amar / querer", nl: "houden van" },
    prepositions: ["van"],
    level: "A1",
    source: "original",
    sentences: [
      { prompt: "Ik hou ___ mijn familie.", accepted: ["van"], translation: { en: "I love my family.", es: "Amo a mi familia." } },
      { prompt: "Zij houdt ___ wandelen in de duinen.", accepted: ["van"], translation: { en: "She loves walking in the dunes.", es: "Le encanta caminar por las dunas." } },
    ],
  },
  {
    id: "denken-aan",
    combination: "denken aan",
    gloss: { en: "to think of / about", es: "pensar en", nl: "denken aan" },
    prepositions: ["aan"],
    level: "A1",
    source: "original",
    sentences: [
      { prompt: "Ik denk vaak ___ mijn oude school.", accepted: ["aan"], translation: { en: "I often think about my old school.", es: "A menudo pienso en mi antigua escuela." } },
      { prompt: "Denk je ___ de afspraak van morgen?", accepted: ["aan"], translation: { en: "Are you thinking about tomorrow's appointment?", es: "¿Piensas en la cita de mañana?" } },
    ],
  },
  {
    id: "kijken-naar",
    combination: "kijken naar",
    gloss: { en: "to look at", es: "mirar", nl: "kijken naar" },
    prepositions: ["naar"],
    level: "A1",
    source: "original",
    sentences: [
      { prompt: "We kijken ___ de nieuwe collectie.", accepted: ["naar"], translation: { en: "We are looking at the new collection.", es: "Estamos mirando la nueva colección." } },
      { prompt: "Kijk ___ dat bord: de trein is vertraagd.", accepted: ["naar"], translation: { en: "Look at that sign: the train is delayed.", es: "Mira ese cartel: el tren va con retraso." } },
    ],
  },
  {
    id: "luisteren-naar",
    combination: "luisteren naar",
    gloss: { en: "to listen to", es: "escuchar", nl: "luisteren naar" },
    prepositions: ["naar"],
    level: "A1",
    source: "original",
    sentences: [
      { prompt: "Ik luister elke ochtend ___ het nieuws.", accepted: ["naar"], translation: { en: "I listen to the news every morning.", es: "Escucho las noticias cada mañana." } },
      { prompt: "Luister goed ___ de uitleg.", accepted: ["naar"], translation: { en: "Listen carefully to the explanation.", es: "Escucha con atención la explicación." } },
    ],
  },
  {
    id: "praten-over",
    combination: "praten over",
    gloss: { en: "to talk about", es: "hablar de", nl: "praten over" },
    prepositions: ["over"],
    level: "A2",
    source: "original",
    sentences: [
      { prompt: "We praten ___ onze plannen voor de zomer.", accepted: ["over"], translation: { en: "We are talking about our summer plans.", es: "Hablamos de nuestros planes de verano." } },
      { prompt: "Heb je al ___ het probleem gepraat?", accepted: ["over"], translation: { en: "Have you already talked about the problem?", es: "¿Ya has hablado del problema?" } },
    ],
  },
  {
    id: "zoeken-naar",
    combination: "zoeken naar",
    gloss: { en: "to search for", es: "buscar", nl: "zoeken naar" },
    prepositions: ["naar"],
    level: "A2",
    source: "original",
    sentences: [
      { prompt: "Ik zoek ___ een betaalbare woning.", accepted: ["naar"], translation: { en: "I am looking for an affordable home.", es: "Busco una vivienda asequible." } },
      { prompt: "Zij zoeken ___ een oplossing.", accepted: ["naar"], translation: { en: "They are looking for a solution.", es: "Buscan una solución." } },
    ],
  },
  {
    id: "beginnen-met",
    combination: "beginnen met",
    gloss: { en: "to start with", es: "empezar con", nl: "beginnen met" },
    prepositions: ["met"],
    level: "A2",
    source: "original",
    sentences: [
      { prompt: "We beginnen ___ de makkelijkste oefening.", accepted: ["met"], translation: { en: "We start with the easiest exercise.", es: "Empezamos con el ejercicio más fácil." } },
      { prompt: "Ben je al ___ je nieuwe baan begonnen?", accepted: ["met"], translation: { en: "Have you already started your new job?", es: "¿Ya has empezado tu nuevo trabajo?" } },
    ],
  },
  {
    id: "helpen-met",
    combination: "helpen met",
    gloss: { en: "to help with", es: "ayudar con", nl: "helpen met" },
    prepositions: ["met"],
    level: "A2",
    source: "original",
    sentences: [
      { prompt: "Kun je mij ___ de boodschappen helpen?", accepted: ["met"], translation: { en: "Can you help me with the shopping?", es: "¿Puedes ayudarme con la compra?" } },
      { prompt: "Hij helpt zijn buur ___ de tuin.", accepted: ["met"], translation: { en: "He helps his neighbour with the garden.", es: "Ayuda a su vecino con el jardín." } },
    ],
  },
  {
    id: "geinteresseerd-zijn-in",
    combination: "geïnteresseerd zijn in",
    gloss: { en: "to be interested in", es: "estar interesado en", nl: "geïnteresseerd zijn in" },
    prepositions: ["in"],
    level: "A2",
    source: "original",
    sentences: [
      { prompt: "Ik ben geïnteresseerd ___ geschiedenis.", accepted: ["in"], translation: { en: "I am interested in history.", es: "Me interesa la historia." } },
      { prompt: "Zij is erg geïnteresseerd ___ talen.", accepted: ["in"], translation: { en: "She is very interested in languages.", es: "Le interesan mucho los idiomas." } },
    ],
  },
  {
    id: "goed-zijn-in",
    combination: "goed zijn in",
    gloss: { en: "to be good at", es: "ser bueno en", nl: "goed zijn in" },
    prepositions: ["in"],
    level: "A2",
    source: "original",
    sentences: [
      { prompt: "Hij is goed ___ wiskunde.", accepted: ["in"], translation: { en: "He is good at maths.", es: "Se le dan bien las matemáticas." } },
      { prompt: "Ben je goed ___ koken?", accepted: ["in"], translation: { en: "Are you good at cooking?", es: "¿Se te da bien cocinar?" } },
    ],
  },
  {
    id: "bang-zijn-voor",
    combination: "bang zijn voor",
    gloss: { en: "to be afraid of", es: "tener miedo de", nl: "bang zijn voor" },
    prepositions: ["voor"],
    level: "A2",
    source: "original",
    sentences: [
      { prompt: "Mijn dochter is bang ___ honden.", accepted: ["voor"], translation: { en: "My daughter is afraid of dogs.", es: "Mi hija tiene miedo de los perros." } },
      { prompt: "Ik ben bang ___ de uitslag.", accepted: ["voor"], translation: { en: "I am afraid of the result.", es: "Tengo miedo del resultado." } },
    ],
  },
  {
    id: "blij-zijn-met",
    combination: "blij zijn met",
    gloss: { en: "to be happy with", es: "estar contento con", nl: "blij zijn met" },
    prepositions: ["met"],
    level: "A2",
    source: "original",
    sentences: [
      { prompt: "We zijn blij ___ het resultaat.", accepted: ["met"], translation: { en: "We are happy with the result.", es: "Estamos contentos con el resultado." } },
      { prompt: "Ik ben blij ___ je hulp.", accepted: ["met"], translation: { en: "I am happy with your help.", es: "Estoy contento con tu ayuda." } },
    ],
  },
  {
    id: "boos-zijn-op",
    combination: "boos zijn op",
    gloss: { en: "to be angry at", es: "estar enfadado con", nl: "boos zijn op" },
    prepositions: ["op"],
    level: "A2",
    source: "original",
    sentences: [
      { prompt: "Zij is boos ___ haar broer.", accepted: ["op"], translation: { en: "She is angry at her brother.", es: "Está enfadada con su hermano." } },
      { prompt: "Waarom ben je boos ___ mij?", accepted: ["op"], translation: { en: "Why are you angry at me?", es: "¿Por qué estás enfadado conmigo?" } },
    ],
  },
  {
    id: "trots-zijn-op",
    combination: "trots zijn op",
    gloss: { en: "to be proud of", es: "estar orgulloso de", nl: "trots zijn op" },
    prepositions: ["op"],
    level: "A2",
    source: "original",
    sentences: [
      { prompt: "Hij is trots ___ zijn dochter.", accepted: ["op"], translation: { en: "He is proud of his daughter.", es: "Está orgulloso de su hija." } },
      { prompt: "We zijn trots ___ wat we bereikt hebben.", accepted: ["op"], translation: { en: "We are proud of what we have achieved.", es: "Estamos orgullosos de lo que hemos logrado." } },
    ],
  },
  {
    id: "afhankelijk-zijn-van",
    combination: "afhankelijk zijn van",
    gloss: { en: "to depend on", es: "depender de", nl: "afhankelijk zijn van" },
    prepositions: ["van"],
    level: "B1",
    source: "original",
    sentences: [
      { prompt: "Het weer is afhankelijk ___ de wind.", accepted: ["van"], translation: { en: "The weather depends on the wind.", es: "El tiempo depende del viento." } },
      { prompt: "Veel mensen zijn afhankelijk ___ het openbaar vervoer.", accepted: ["van"], translation: { en: "Many people depend on public transport.", es: "Muchas personas dependen del transporte público." } },
    ],
  },
  {
    id: "wennen-aan",
    combination: "wennen aan",
    gloss: { en: "to get used to", es: "acostumbrarse a", nl: "wennen aan" },
    prepositions: ["aan"],
    level: "B1",
    source: "original",
    sentences: [
      { prompt: "Het duurt even voordat je ___ het klimaat went.", accepted: ["aan"], translation: { en: "It takes a while to get used to the climate.", es: "Tarda un poco acostumbrarse al clima." } },
      { prompt: "Ik ben nog niet gewend ___ het vroege opstaan.", accepted: ["aan"], translation: { en: "I am not used to getting up early yet.", es: "Todavía no estoy acostumbrado a levantarme temprano." } },
    ],
  },
  {
    id: "reageren-op",
    combination: "reageren op",
    gloss: { en: "to react to", es: "reaccionar a", nl: "reageren op" },
    prepositions: ["op"],
    level: "B1",
    source: "original",
    sentences: [
      { prompt: "Hij reageerde niet ___ mijn e-mail.", accepted: ["op"], translation: { en: "He did not react to my email.", es: "No reaccionó a mi correo." } },
      { prompt: "Hoe reageerde zij ___ het nieuws?", accepted: ["op"], translation: { en: "How did she react to the news?", es: "¿Cómo reaccionó a la noticia?" } },
    ],
  },
  {
    id: "zorgen-voor",
    combination: "zorgen voor",
    gloss: { en: "to take care of", es: "cuidar de", nl: "zorgen voor" },
    prepositions: ["voor"],
    level: "B1",
    source: "original",
    sentences: [
      { prompt: "Wie zorgt ___ de planten als we weg zijn?", accepted: ["voor"], translation: { en: "Who takes care of the plants while we are away?", es: "¿Quién cuida las plantas mientras estamos fuera?" } },
      { prompt: "Zij zorgt goed ___ haar ouders.", accepted: ["voor"], translation: { en: "She takes good care of her parents.", es: "Cuida bien de sus padres." } },
    ],
  },
  {
    id: "kiezen-voor",
    combination: "kiezen voor",
    gloss: { en: "to choose for", es: "optar por", nl: "kiezen voor" },
    prepositions: ["voor"],
    level: "B1",
    source: "original",
    sentences: [
      { prompt: "Ik kies ___ de trein.", accepted: ["voor"], translation: { en: "I choose the train.", es: "Opto por el tren." } },
      { prompt: "Waarom heb je ___ die opleiding gekozen?", accepted: ["voor"], translation: { en: "Why did you choose that programme?", es: "¿Por qué elegiste ese programa?" } },
    ],
  },
  {
    id: "verantwoordelijk-zijn-voor",
    combination: "verantwoordelijk zijn voor",
    gloss: { en: "to be responsible for", es: "ser responsable de", nl: "verantwoordelijk zijn voor" },
    prepositions: ["voor"],
    level: "B1",
    source: "original",
    sentences: [
      { prompt: "De manager is verantwoordelijk ___ het team.", accepted: ["voor"], translation: { en: "The manager is responsible for the team.", es: "El gerente es responsable del equipo." } },
      { prompt: "Wie is verantwoordelijk ___ deze fout?", accepted: ["voor"], translation: { en: "Who is responsible for this mistake?", es: "¿Quién es responsable de este error?" } },
    ],
  },
  {
    id: "last-hebben-van",
    combination: "last hebben van",
    gloss: { en: "to suffer from", es: "sufrir de", nl: "last hebben van" },
    prepositions: ["van"],
    level: "B1",
    source: "original",
    sentences: [
      { prompt: "Ik heb veel last ___ hoofdpijn.", accepted: ["van"], translation: { en: "I suffer a lot from headaches.", es: "Sufro mucho de dolores de cabeza." } },
      { prompt: "Heb je nog last ___ je knie?", accepted: ["van"], translation: { en: "Are you still bothered by your knee?", es: "¿Todavía tienes molestias en la rodilla?" } },
    ],
  },
  {
    id: "belangstelling-hebben-voor",
    combination: "belangstelling hebben voor",
    gloss: { en: "to have an interest in", es: "tener interés en", nl: "belangstelling hebben voor" },
    prepositions: ["voor"],
    level: "B2",
    source: "original",
    sentences: [
      { prompt: "Zij heeft veel belangstelling ___ kunst.", accepted: ["voor"], translation: { en: "She has a strong interest in art.", es: "Tiene mucho interés en el arte." } },
      { prompt: "Heb je belangstelling ___ een cursus Nederlands?", accepted: ["voor"], translation: { en: "Are you interested in a Dutch course?", es: "¿Tienes interés en un curso de neerlandés?" } },
    ],
  },
  {
    id: "denken-over",
    combination: "denken over",
    gloss: { en: "to think about (an opinion)", es: "pensar sobre", nl: "denken over" },
    prepositions: ["over"],
    level: "B2",
    source: "original",
    sentences: [
      { prompt: "Wat denk je ___ het voorstel?", accepted: ["over"], translation: { en: "What do you think about the proposal?", es: "¿Qué piensas de la propuesta?" } },
      { prompt: "We denken nog ___ de vakantiebestemming.", accepted: ["over"], translation: { en: "We are still thinking about the holiday destination.", es: "Todavía estamos pensando en el destino de vacaciones." } },
    ],
  },
];
