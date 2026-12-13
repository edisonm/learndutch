import type { Localized } from "@/i18n/locales";
import type { UnitId } from "./types";
import type { CefrLevel } from "./types";

/** Vocabulary is grouped into unit decks. */
export type Deck = UnitId;

export type VocabCard = {
  id: string;
  deck: Deck;
  nl: string;
  gloss: Localized<string>;
  example?: string;
  level?: CefrLevel;
  /** Provenance marker; static project content is `original`. */
  source?: string;
};

export const vocab: VocabCard[] = [
  // ── A1 → A2 · Hello! ─────────────────────────────────────────────────────
  { id: "hello-hallo", deck: "a1-a2-01", nl: "hallo", gloss: { en: "hello", es: "hola", nl: "groet die je zegt als je iemand ontmoet" }, example: "Hallo, ik ben Maria." },
  { id: "hello-goedemorgen", deck: "a1-a2-01", nl: "goedemorgen", gloss: { en: "good morning", es: "buenos días", nl: "groet in de ochtend" }, example: "Goedemorgen, mevrouw De Vries." },
  { id: "hello-naam", deck: "a1-a2-01", nl: "de naam", gloss: { en: "name", es: "el nombre", nl: "hoe iemand heet" }, example: "Mijn naam is Omar." },
  { id: "hello-heten", deck: "a1-a2-01", nl: "heten", gloss: { en: "to be called", es: "llamarse", nl: "een naam hebben" }, example: "Hoe heet jij?" },
  { id: "hello-komen-uit", deck: "a1-a2-01", nl: "komen uit", gloss: { en: "to come from", es: "venir de", nl: "afkomstig zijn van een plaats" }, example: "Ik kom uit Spanje." },
  { id: "hello-leeftijd", deck: "a1-a2-01", nl: "de leeftijd", gloss: { en: "age", es: "la edad", nl: "hoe oud iemand is" }, example: "Wat is je leeftijd?" },
  { id: "hello-land", deck: "a1-a2-01", nl: "het land", gloss: { en: "country", es: "el país", nl: "een staat met eigen grenzen" }, example: "Uit welk land kom je?" },
  { id: "hello-taal", deck: "a1-a2-01", nl: "de taal", gloss: { en: "language", es: "el idioma", nl: "systeem om met elkaar te praten" }, example: "Nederlands is een moeilijke taal." },
  { id: "hello-wonen", deck: "a1-a2-01", nl: "wonen", gloss: { en: "to live", es: "vivir", nl: "op een plek je huis hebben" }, example: "Ik woon in Utrecht." },
  { id: "hello-buur", deck: "a1-a2-01", nl: "de buur", gloss: { en: "neighbour", es: "el vecino", nl: "iemand die naast je woont" }, example: "Mijn buur is erg vriendelijk." },
  { id: "hello-kennismaken", deck: "a1-a2-01", nl: "kennismaken", gloss: { en: "to get acquainted", es: "conocerse", nl: "voor het eerst iemand ontmoeten" }, example: "We maken kennis tijdens de cursus." },
  { id: "hello-totziens", deck: "a1-a2-01", nl: "tot ziens", gloss: { en: "goodbye", es: "hasta luego", nl: "groet als je weggaat" }, example: "Tot ziens, tot volgende week!" },

  // ── A1 → A2 · Shopping ───────────────────────────────────────────────────
  { id: "shop-boodschappen", deck: "a1-a2-03", nl: "de boodschappen", gloss: { en: "groceries", es: "la compra", nl: "dingen die je in een winkel koopt" }, example: "Ik doe elke zaterdag boodschappen." },
  { id: "shop-prijs", deck: "a1-a2-03", nl: "de prijs", gloss: { en: "price", es: "el precio", nl: "hoeveel iets kost" }, example: "Wat is de prijs van deze kaas?" },
  { id: "shop-goedkoop", deck: "a1-a2-03", nl: "goedkoop", gloss: { en: "cheap", es: "barato", nl: "niet veel geld kostend" }, example: "Deze appels zijn goedkoop." },
  { id: "shop-duur", deck: "a1-a2-03", nl: "duur", gloss: { en: "expensive", es: "caro", nl: "veel geld kostend" }, example: "Die fiets is te duur." },
  { id: "shop-bon", deck: "a1-a2-03", nl: "de bon", gloss: { en: "receipt", es: "el recibo", nl: "papier als bewijs van betaling" }, example: "Mag ik de bon, alstublieft?" },

  // ── A1 → A2 · Food and drink ─────────────────────────────────────────────
  { id: "food-brood", deck: "a1-a2-04", nl: "het brood", gloss: { en: "bread", es: "pan", nl: "voedsel van gebakken deeg" }, example: "Ik koop brood bij de bakker." },
  { id: "food-melk", deck: "a1-a2-04", nl: "de melk", gloss: { en: "milk", es: "leche", nl: "wit drinkbaar vocht van koeien" }, example: "Er is geen melk meer." },
  { id: "food-kaas", deck: "a1-a2-04", nl: "de kaas", gloss: { en: "cheese", es: "queso", nl: "gemaakt van melk, hard of zacht" } },
  { id: "food-boter", deck: "a1-a2-04", nl: "de boter", gloss: { en: "butter", es: "mantequilla", nl: "vet van room, om op brood te smeren" } },
  { id: "food-vlees", deck: "a1-a2-04", nl: "het vlees", gloss: { en: "meat", es: "carne", nl: "eetbaar deel van een dier" } },
  { id: "food-groente", deck: "a1-a2-04", nl: "de groente", gloss: { en: "vegetable", es: "verdura", nl: "plantaardig voedsel, zoals wortel of sla" } },
  { id: "food-fruit", deck: "a1-a2-04", nl: "het fruit", gloss: { en: "fruit", es: "fruta", nl: "zoete, eetbare vruchten" } },
  { id: "food-honger", deck: "a1-a2-04", nl: "de honger", gloss: { en: "hunger", es: "hambre", nl: "behoefte om te eten" }, example: "Ik heb honger." },
  { id: "food-rekening", deck: "a1-a2-04", nl: "de rekening", gloss: { en: "the bill", es: "la cuenta", nl: "bedrag dat je na het eten betaalt" }, example: "Mag ik de rekening, alstublieft?" },
  { id: "food-keuken", deck: "a1-a2-04", nl: "de keuken", gloss: { en: "kitchen", es: "cocina", nl: "ruimte waar je eten maakt" } },
  { id: "food-lekker", deck: "a1-a2-04", nl: "lekker", gloss: { en: "tasty / nice", es: "rico / bueno", nl: "dat smaakt goed" } },
  { id: "food-koken", deck: "a1-a2-04", nl: "koken", gloss: { en: "to cook", es: "cocinar", nl: "eten maken" } },

  // ── A1 → A2 · On the way ─────────────────────────────────────────────────
  { id: "travel-trein", deck: "a1-a2-05", nl: "de trein", gloss: { en: "train", es: "tren", nl: "voertuig op rails voor reizigers" }, example: "De trein naar Utrecht vertrekt om tien uur." },
  { id: "travel-station", deck: "a1-a2-05", nl: "het station", gloss: { en: "station", es: "estación", nl: "plek waar treinen stoppen" } },
  { id: "travel-vliegveld", deck: "a1-a2-05", nl: "het vliegveld", gloss: { en: "airport", es: "aeropuerto", nl: "plek waar vliegtuigen landen en opstijgen" } },
  { id: "travel-kaartje", deck: "a1-a2-05", nl: "het kaartje", gloss: { en: "ticket", es: "billete", nl: "bewijs om te reizen" }, example: "Ik wil een kaartje naar Amsterdam." },
  { id: "travel-reis", deck: "a1-a2-05", nl: "de reis", gloss: { en: "trip / journey", es: "viaje", nl: "tocht naar een andere plek" } },
  { id: "travel-koffer", deck: "a1-a2-05", nl: "de koffer", gloss: { en: "suitcase", es: "maleta", nl: "tas om kleren in te reizen" } },
  { id: "travel-hotel", deck: "a1-a2-05", nl: "het hotel", gloss: { en: "hotel", es: "hotel", nl: "gebouw waar je slaapt als je reist" } },
  { id: "travel-plattegrond", deck: "a1-a2-05", nl: "de plattegrond", gloss: { en: "map (of a city or building)", es: "plano (de una ciudad o edificio)", nl: "tekening van een stad of gebouw" } },
  { id: "travel-vertrekken", deck: "a1-a2-05", nl: "vertrekken", gloss: { en: "to depart / leave", es: "salir / partir", nl: "weggaan" } },
  { id: "travel-aankomen", deck: "a1-a2-05", nl: "aankomen", gloss: { en: "to arrive", es: "llegar", nl: "op de plek komen waar je heen ging" } },
  { id: "travel-vertraging", deck: "a1-a2-05", nl: "de vertraging", gloss: { en: "delay", es: "retraso", nl: "later zijn dan gepland" }, example: "Er is een vertraging van tien minuten." },
  { id: "travel-richting", deck: "a1-a2-05", nl: "de richting", gloss: { en: "direction", es: "dirección", nl: "de kant waarheen iets gaat" } },

  // ── A1 → A2 · Work ───────────────────────────────────────────────────────
  { id: "work-werk", deck: "a1-a2-07", nl: "het werk", gloss: { en: "work / job", es: "trabajo", nl: "activiteit waarmee je geld verdient" } },
  { id: "work-baas", deck: "a1-a2-07", nl: "de baas", gloss: { en: "boss", es: "jefe", nl: "leidinggevende" }, example: "Mijn baas is heel aardig." },
  { id: "work-collega", deck: "a1-a2-07", nl: "de collega", gloss: { en: "colleague", es: "compañero de trabajo", nl: "iemand die met jou werkt" } },
  { id: "work-vergadering", deck: "a1-a2-07", nl: "de vergadering", gloss: { en: "meeting", es: "reunión", nl: "bijeenkomst om iets te bespreken" }, example: "De vergadering begint om negen uur." },
  { id: "work-salaris", deck: "a1-a2-07", nl: "het salaris", gloss: { en: "salary", es: "salario", nl: "geld dat je maandelijks voor je werk krijgt" } },
  { id: "work-kantoor", deck: "a1-a2-07", nl: "het kantoor", gloss: { en: "office", es: "oficina", nl: "ruimte waar je werkt, met bureaus" } },
  { id: "work-vakantie", deck: "a1-a2-07", nl: "de vakantie", gloss: { en: "holiday / vacation", es: "vacaciones", nl: "tijd vrij van werk of school" } },
  { id: "work-ziek", deck: "a1-a2-07", nl: "ziek", gloss: { en: "sick", es: "enfermo", nl: "niet gezond" } },
  { id: "work-pauze", deck: "a1-a2-07", nl: "de pauze", gloss: { en: "break", es: "la pausa", nl: "korte tijd dat je stopt met werken" }, example: "We hebben pauze om twaalf uur." },
  { id: "work-uur", deck: "a1-a2-07", nl: "het uur", gloss: { en: "hour", es: "la hora", nl: "zestig minuten" }, example: "Ik werk acht uur per dag." },

  // ── A2 → B1 · Identity and stories ───────────────────────────────────────
  { id: "identity-verhaal", deck: "a2-b1-01", nl: "het verhaal", gloss: { en: "story", es: "la historia", nl: "vertelling van gebeurtenissen" }, example: "Ze vertelde haar verhaal aan de groep." },
  { id: "identity-gebeurtenis", deck: "a2-b1-01", nl: "de gebeurtenis", gloss: { en: "event", es: "el acontecimiento", nl: "iets dat gebeurt" }, example: "Dat was een belangrijke gebeurtenis in mijn leven." },
  { id: "identity-jeugd", deck: "a2-b1-01", nl: "de jeugd", gloss: { en: "childhood / youth", es: "la juventud", nl: "de tijd dat je jong bent" } },
  { id: "identity-opgroeien", deck: "a2-b1-01", nl: "opgroeien", gloss: { en: "to grow up", es: "crecer", nl: "volwassen worden" }, example: "Ik ben opgegroeid in een klein dorp." },
  { id: "identity-verhuizen", deck: "a2-b1-01", nl: "verhuizen", gloss: { en: "to move house", es: "mudarse", nl: "naar een ander huis gaan" }, example: "We zijn vorig jaar verhuisd." },
  { id: "identity-keerpunt", deck: "a2-b1-01", nl: "het keerpunt", gloss: { en: "turning point", es: "el punto de inflexión", nl: "moment waarop alles verandert" } },
  { id: "identity-beslissing", deck: "a2-b1-01", nl: "de beslissing", gloss: { en: "decision", es: "la decisión", nl: "keuze die je maakt" } },
  { id: "identity-achtergrond", deck: "a2-b1-01", nl: "de achtergrond", gloss: { en: "background", es: "el origen", nl: "waar je vandaan komt en wat je hebt meegemaakt" } },
  { id: "identity-ervaring", deck: "a2-b1-01", nl: "de ervaring", gloss: { en: "experience", es: "la experiencia", nl: "wat je hebt meegemaakt of geleerd" } },
  { id: "identity-herinnering", deck: "a2-b1-01", nl: "de herinnering", gloss: { en: "memory", es: "el recuerdo", nl: "iets wat je nog weet uit het verleden" } },
  { id: "identity-aanpassen", deck: "a2-b1-01", nl: "zich aanpassen", gloss: { en: "to adapt", es: "adaptarse", nl: "je gedrag veranderen zodat het past" }, example: "Het kostte tijd om me aan te passen." },
  { id: "identity-identiteit", deck: "a2-b1-01", nl: "de identiteit", gloss: { en: "identity", es: "la identidad", nl: "wie je bent" } },

  // ── A2 → B1 · Work and career ────────────────────────────────────────────
  { id: "career-sollicitatie", deck: "a2-b1-04", nl: "de sollicitatie", gloss: { en: "job application", es: "la solicitud de empleo", nl: "poging om een baan te krijgen" } },
  { id: "career-overwerken", deck: "a2-b1-04", nl: "overwerken", gloss: { en: "to work overtime", es: "hacer horas extra", nl: "langer werken dan afgesproken" } },
  { id: "career-deadline", deck: "a2-b1-04", nl: "de deadline", gloss: { en: "deadline", es: "la fecha límite", nl: "tijdstip waarop iets klaar moet zijn" } },
  { id: "career-vergaderen", deck: "a2-b1-04", nl: "vergaderen", gloss: { en: "to hold a meeting", es: "reunirse", nl: "een vergadering houden" } },
  { id: "career-motivatie", deck: "a2-b1-04", nl: "de motivatie", gloss: { en: "motivation", es: "la motivación", nl: "de reden waarom je iets wilt" } },
  { id: "career-ervaring", deck: "a2-b1-04", nl: "de werkervaring", gloss: { en: "work experience", es: "la experiencia laboral", nl: "wat je al hebt gedaan in je werk" } },
  { id: "career-solliciteren", deck: "a2-b1-04", nl: "solliciteren", gloss: { en: "to apply for a job", es: "solicitar un empleo", nl: "proberen een baan te krijgen" } },
  { id: "career-feedback", deck: "a2-b1-04", nl: "de feedback", gloss: { en: "feedback", es: "los comentarios", nl: "uitleg over hoe je iets beter kunt doen" } },

  // ── B1 → B2 · News and opinion ───────────────────────────────────────────
  { id: "news-nieuws", deck: "b1-b2-01", nl: "het nieuws", gloss: { en: "the news", es: "las noticias", nl: "informatie over wat er net is gebeurd" }, example: "Ik lees het nieuws elke ochtend." },
  { id: "news-mening", deck: "b1-b2-01", nl: "de mening", gloss: { en: "opinion", es: "la opinión", nl: "wat je ergens van vindt" }, example: "Naar mijn mening is het plan te duur." },
  { id: "news-feit", deck: "b1-b2-01", nl: "het feit", gloss: { en: "fact", es: "el hecho", nl: "iets wat echt zo is" } },
  { id: "news-bewering", deck: "b1-b2-01", nl: "de bewering", gloss: { en: "claim", es: "la afirmación", nl: "iets wat iemand zegt dat nog bewezen moet worden" } },
  { id: "news-bron", deck: "b1-b2-01", nl: "de bron", gloss: { en: "source", es: "la fuente", nl: "de plek waar informatie vandaan komt" } },
  { id: "news-betrouwbaar", deck: "b1-b2-01", nl: "betrouwbaar", gloss: { en: "reliable", es: "fiable", nl: "je kunt erop vertrouwen" } },
  { id: "news-invalshoek", deck: "b1-b2-01", nl: "de invalshoek", gloss: { en: "angle / perspective", es: "el enfoque", nl: "de manier waarop je naar iets kijkt" } },
  { id: "news-standpunt", deck: "b1-b2-01", nl: "het standpunt", gloss: { en: "position / stance", es: "la postura", nl: "duidelijke mening over een onderwerp" } },
  { id: "news-tegenstelling", deck: "b1-b2-01", nl: "de tegenstelling", gloss: { en: "contrast / contradiction", es: "la contradicción", nl: "verschil tussen twee dingen die niet passen" } },
  { id: "news-genuanceerd", deck: "b1-b2-01", nl: "genuanceerd", gloss: { en: "nuanced", es: "matizado", nl: "met oog voor verschillende kanten" } },
  { id: "news-discussie", deck: "b1-b2-01", nl: "de discussie", gloss: { en: "discussion", es: "el debate", nl: "gesprek waarin mensen het oneens zijn" } },
  { id: "news-onderbouwen", deck: "b1-b2-01", nl: "onderbouwen", gloss: { en: "to substantiate", es: "fundamentar", nl: "met argumenten duidelijk maken" }, example: "Kun je je mening met feiten onderbouwen?" },

  // ── B1 → B2 · Culture and art ────────────────────────────────────────────
  { id: "art-tentoonstelling", deck: "b1-b2-02", nl: "de tentoonstelling", gloss: { en: "exhibition", es: "la exposición", nl: "plek waar kunst te zien is" } },
  { id: "art-schilderij", deck: "b1-b2-02", nl: "het schilderij", gloss: { en: "painting", es: "el cuadro", nl: "kunstwerk op doek" } },
  { id: "art-roman", deck: "b1-b2-02", nl: "de roman", gloss: { en: "novel", es: "la novela", nl: "lang verhaal in een boek" } },
  { id: "art-verhaal", deck: "b1-b2-02", nl: "de verhaallijn", gloss: { en: "plot", es: "la trama", nl: "de opeenvolging van gebeurtenissen" } },
  { id: "art-boodschap", deck: "b1-b2-02", nl: "de boodschap", gloss: { en: "message", es: "el mensaje", nl: "wat de maker wil zeggen" } },
  { id: "art-ontroerend", deck: "b1-b2-02", nl: "ontroerend", gloss: { en: "moving / touching", es: "conmovedor", nl: "wat je emotioneel raakt" } },
  { id: "art-smaak", deck: "b1-b2-02", nl: "de smaak", gloss: { en: "taste", es: "el gusto", nl: "wat je mooi of goed vindt" } },
];
