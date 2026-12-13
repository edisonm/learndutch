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
  // ── A1 · First steps · Hello! ────────────────────────────────────────────
  { id: "first-hallo", deck: "a0-a1-01", nl: "hallo", gloss: { en: "hello", es: "hola", nl: "groet als je iemand ontmoet" }, example: "Hallo, ik ben Maria." },
  { id: "first-dag", deck: "a0-a1-01", nl: "dag", gloss: { en: "hi / bye", es: "hola / adiós", nl: "korte, informele groet" }, example: "Dag! Tot later." },
  { id: "first-totziens", deck: "a0-a1-01", nl: "tot ziens", gloss: { en: "goodbye", es: "hasta luego", nl: "groet als je weggaat" }, example: "Tot ziens, tot morgen!" },
  { id: "first-naam", deck: "a0-a1-01", nl: "de naam", gloss: { en: "name", es: "el nombre", nl: "hoe iemand heet" }, example: "Mijn naam is Luis." },
  { id: "first-heten", deck: "a0-a1-01", nl: "heten", gloss: { en: "to be called", es: "llamarse", nl: "een naam hebben" }, example: "Hoe heet jij?" },
  { id: "first-ja", deck: "a0-a1-01", nl: "ja", gloss: { en: "yes", es: "sí", nl: "niet nee" }, example: "Ja, dat klopt." },
  { id: "first-nee", deck: "a0-a1-01", nl: "nee", gloss: { en: "no", es: "no", nl: "niet ja" }, example: "Nee, dank je." },
  { id: "first-dankje", deck: "a0-a1-01", nl: "dank je", gloss: { en: "thank you", es: "gracias", nl: "wat je zegt als iemand je geholpen heeft" }, example: "Dank je wel!" },
  { id: "first-alsjeblieft", deck: "a0-a1-01", nl: "alsjeblieft", gloss: { en: "please", es: "por favor", nl: "om iets vriendelijk te vragen" }, example: "Ik wil een koffie, alsjeblieft." },
  { id: "first-sorry", deck: "a0-a1-01", nl: "sorry", gloss: { en: "sorry", es: "lo siento", nl: "wat je zegt als je een fout maakt" }, example: "Sorry, ik ben te laat." },

  // ── A1 · First steps · Numbers and letters ───────────────────────────────
  { id: "count-nul", deck: "a0-a1-02", nl: "nul", gloss: { en: "zero", es: "cero", nl: "het getal zonder iets" } },
  { id: "count-twee", deck: "a0-a1-02", nl: "twee", gloss: { en: "two", es: "dos", nl: "het getal 2" }, example: "Ik heb twee kinderen." },
  { id: "count-vijf", deck: "a0-a1-02", nl: "vijf", gloss: { en: "five", es: "cinco", nl: "het getal 5" } },
  { id: "count-tien", deck: "a0-a1-02", nl: "tien", gloss: { en: "ten", es: "diez", nl: "het getal 10" }, example: "Het is tien uur." },
  { id: "count-getal", deck: "a0-a1-02", nl: "het getal", gloss: { en: "number", es: "el número", nl: "een cijfer, zoals 3 of 12" } },
  { id: "count-hoeoud", deck: "a0-a1-02", nl: "hoe oud", gloss: { en: "how old", es: "cuántos años", nl: "naar de leeftijd vragen" }, example: "Hoe oud bent u?" },
  { id: "count-telefoonnummer", deck: "a0-a1-02", nl: "het telefoonnummer", gloss: { en: "phone number", es: "el número de teléfono", nl: "cijfers waarmee je iemand belt" }, example: "Wat is je telefoonnummer?" },
  { id: "count-letter", deck: "a0-a1-02", nl: "de letter", gloss: { en: "letter", es: "la letra", nl: "een teken van het alfabet, zoals A of b" } },
  { id: "count-spellen", deck: "a0-a1-02", nl: "spellen", gloss: { en: "to spell", es: "deletrear", nl: "een woord letter voor letter zeggen" }, example: "Kun je dat spellen?" },
  { id: "count-mijn", deck: "a0-a1-02", nl: "mijn", gloss: { en: "my", es: "mi", nl: "van mij" }, example: "Mijn naam is Ali." },

  // ── A1 · First steps · Family and people ─────────────────────────────────
  { id: "family-vader", deck: "a0-a1-03", nl: "de vader", gloss: { en: "father / dad", es: "el padre", nl: "een man die vader van iemand is" }, example: "Mijn vader woont in Spanje." },
  { id: "family-moeder", deck: "a0-a1-03", nl: "de moeder", gloss: { en: "mother / mom", es: "la madre", nl: "een vrouw die moeder van iemand is" } },
  { id: "family-zoon", deck: "a0-a1-03", nl: "de zoon", gloss: { en: "son", es: "el hijo", nl: "een jongen of man die kind van iemand is" } },
  { id: "family-dochter", deck: "a0-a1-03", nl: "de dochter", gloss: { en: "daughter", es: "la hija", nl: "een meisje of vrouw die kind van iemand is" } },
  { id: "family-broer", deck: "a0-a1-03", nl: "de broer", gloss: { en: "brother", es: "el hermano", nl: "een man of jongen met hetzelfde ouderpaar als jij" }, example: "Mijn broer is ouder dan ik." },
  { id: "family-zus", deck: "a0-a1-03", nl: "de zus", gloss: { en: "sister", es: "la hermana", nl: "een vrouw of meisje met hetzelfde ouderpaar als jij" } },
  { id: "family-kind", deck: "a0-a1-03", nl: "het kind", gloss: { en: "child", es: "el niño / la niña", nl: "een jong mens" }, example: "Het kind speelt in de tuin." },
  { id: "family-man", deck: "a0-a1-03", nl: "de man", gloss: { en: "man / husband", es: "el hombre / el marido", nl: "een volwassen man" }, example: "Dat is mijn man." },
  { id: "family-vrouw", deck: "a0-a1-03", nl: "de vrouw", gloss: { en: "woman / wife", es: "la mujer", nl: "een volwassen vrouw" }, example: "Mijn vrouw werkt op een school." },
  { id: "family-gezin", deck: "a0-a1-03", nl: "het gezin", gloss: { en: "family (the people at home)", es: "la familia", nl: "de mensen die samen in een huis wonen" } },

  // ── A1 · First steps · Days, colours and time ────────────────────────────
  { id: "day-maandag", deck: "a0-a1-04", nl: "maandag", gloss: { en: "Monday", es: "el lunes", nl: "de eerste dag van de week" }, example: "Vandaag is het maandag." },
  { id: "day-zaterdag", deck: "a0-a1-04", nl: "zaterdag", gloss: { en: "Saturday", es: "el sábado", nl: "de dag voor zondag" } },
  { id: "day-dag", deck: "a0-a1-04", nl: "de dag", gloss: { en: "day", es: "el día", nl: "de tijd tussen zonsopgang en zonsondergang" }, example: "Het is een mooie dag." },
  { id: "day-vandaag", deck: "a0-a1-04", nl: "vandaag", gloss: { en: "today", es: "hoy", nl: "deze dag" }, example: "Vandaag regent het." },
  { id: "day-morgen", deck: "a0-a1-04", nl: "morgen", gloss: { en: "tomorrow", es: "mañana", nl: "de dag na vandaag" }, example: "Morgen werk ik." },
  { id: "day-rood", deck: "a0-a1-04", nl: "rood", gloss: { en: "red", es: "rojo", nl: "de kleur van een tomaat" }, example: "De auto is rood." },
  { id: "day-blauw", deck: "a0-a1-04", nl: "blauw", gloss: { en: "blue", es: "azul", nl: "de kleur van de lucht" } },
  { id: "day-groen", deck: "a0-a1-04", nl: "groen", gloss: { en: "green", es: "verde", nl: "de kleur van gras" } },
  { id: "day-uur", deck: "a0-a1-04", nl: "het uur", gloss: { en: "hour / o'clock", es: "la hora", nl: "een tijdseenheid; ook: hoe laat het is" }, example: "Het is één uur." },
  { id: "day-hoelaat", deck: "a0-a1-04", nl: "hoe laat", gloss: { en: "what time", es: "qué hora", nl: "naar de tijd vragen" }, example: "Hoe laat is het?" },

  // ── A1 · First steps · Food and drink ────────────────────────────────────
  { id: "taste-brood", deck: "a0-a1-05", nl: "het brood", gloss: { en: "bread", es: "el pan", nl: "voedsel dat je bij de bakker koopt" }, example: "Ik koop brood bij de bakker." },
  { id: "taste-water", deck: "a0-a1-05", nl: "het water", gloss: { en: "water", es: "el agua", nl: "heldere drank" }, example: "Ik drink water." },
  { id: "taste-koffie", deck: "a0-a1-05", nl: "de koffie", gloss: { en: "coffee", es: "el café", nl: "donkere drank die veel mensen drinken" }, example: "Ik wil een koffie, alsjeblieft." },
  { id: "taste-thee", deck: "a0-a1-05", nl: "de thee", gloss: { en: "tea", es: "el té", nl: "drank met heet water en theebladeren" } },
  { id: "taste-melk", deck: "a0-a1-05", nl: "de melk", gloss: { en: "milk", es: "la leche", nl: "witte drank van de koe" } },
  { id: "taste-appel", deck: "a0-a1-05", nl: "de appel", gloss: { en: "apple", es: "la manzana", nl: "rond fruit, rood of groen" }, example: "Een appel, alsjeblieft." },
  { id: "taste-banaan", deck: "a0-a1-05", nl: "de banaan", gloss: { en: "banana", es: "el plátano", nl: "geel fruit" } },
  { id: "taste-ei", deck: "a0-a1-05", nl: "het ei", gloss: { en: "egg", es: "el huevo", nl: "wat een kip legt; je kunt het eten" } },
  { id: "taste-lekker", deck: "a0-a1-05", nl: "lekker", gloss: { en: "tasty", es: "rico", nl: "wat goed smaakt" }, example: "De soep is lekker." },
  { id: "taste-drinken", deck: "a0-a1-05", nl: "drinken", gloss: { en: "to drink", es: "beber", nl: "een drank naar binnen nemen" }, example: "Wil je water of thee?" },
  { id: "taste-eten", deck: "a0-a1-05", nl: "eten", gloss: { en: "to eat", es: "comer", nl: "voedsel naar binnen nemen" } },
  { id: "taste-graag", deck: "a0-a1-05", nl: "graag", gloss: { en: "gladly (to make a request friendly)", es: "con gusto / por favor", nl: "om iets vriendelijk te vragen" }, example: "Ik wil een thee, graag." },

  // ── A1 · First steps · At the shop ───────────────────────────────────────
  { id: "store-winkel", deck: "a0-a1-06", nl: "de winkel", gloss: { en: "shop / store", es: "la tienda", nl: "plek waar je dingen koopt" }, example: "De winkel is open van negen tot zes." },
  { id: "store-markt", deck: "a0-a1-06", nl: "de markt", gloss: { en: "market", es: "el mercado", nl: "plek waar op bepaalde dagen eten en andere dingen verkocht worden" } },
  { id: "store-geld", deck: "a0-a1-06", nl: "het geld", gloss: { en: "money", es: "el dinero", nl: "metaal en papier om dingen voor te betalen" }, example: "Ik heb geen geld bij me." },
  { id: "store-duur", deck: "a0-a1-06", nl: "duur", gloss: { en: "expensive", es: "caro", nl: "waarvan je veel geld moet betalen" }, example: "Die jas is te duur." },
  { id: "store-goedkoop", deck: "a0-a1-06", nl: "goedkoop", gloss: { en: "cheap", es: "barato", nl: "waarvan je weinig geld hoeft te betalen" } },
  { id: "store-kopen", deck: "a0-a1-06", nl: "kopen", gloss: { en: "to buy", es: "comprar", nl: "iets met geld krijgen" }, example: "Ik koop een brood." },
  { id: "store-betalen", deck: "a0-a1-06", nl: "betalen", gloss: { en: "to pay", es: "pagar", nl: "geld geven voor iets" }, example: "Waar kan ik betalen?" },
  { id: "store-kassa", deck: "a0-a1-06", nl: "de kassa", gloss: { en: "checkout / till", es: "la caja", nl: "plek in de winkel waar je betaalt" } },
  { id: "store-boodschappen", deck: "a0-a1-06", nl: "de boodschappen", gloss: { en: "groceries", es: "las compras", nl: "dingen die je voor het huis koopt" }, example: "Ik doe elke zaterdag de boodschappen." },
  { id: "store-bon", deck: "a0-a1-06", nl: "de bon", gloss: { en: "receipt", es: "el recibo", nl: "papier dat bewijst dat je betaald hebt" }, example: "Wil je de bon?" },

  // ── A1 · First steps · Home and things ───────────────────────────────────
  { id: "home-huis", deck: "a0-a1-07", nl: "het huis", gloss: { en: "house", es: "la casa", nl: "gebouw waar mensen in wonen" }, example: "Mijn huis is klein." },
  { id: "home-kamer", deck: "a0-a1-07", nl: "de kamer", gloss: { en: "room", es: "la habitación", nl: "een deel van een huis met eigen muren" } },
  { id: "home-tafel", deck: "a0-a1-07", nl: "de tafel", gloss: { en: "table", es: "la mesa", nl: "meubel met een vlakke bovenkant waarop je dingen zet" }, example: "Het eten staat op de tafel." },
  { id: "home-bed", deck: "a0-a1-07", nl: "het bed", gloss: { en: "bed", es: "la cama", nl: "meubel om te slapen" } },
  { id: "home-stoel", deck: "a0-a1-07", nl: "de stoel", gloss: { en: "chair", es: "la silla", nl: "meubel om op te zitten" } },
  { id: "home-raam", deck: "a0-a1-07", nl: "het raam", gloss: { en: "window", es: "la ventana", nl: "openening in een muur met glas" }, example: "Het raam is open." },
  { id: "home-deur", deck: "a0-a1-07", nl: "de deur", gloss: { en: "door", es: "la puerta", nl: "je gaat door de deur naar binnen of naar buiten" } },
  { id: "home-sleutel", deck: "a0-a1-07", nl: "de sleutel", gloss: { en: "key", es: "la llave", nl: "dingen om een slot mee open te maken" }, example: "Ik zoek mijn sleutels." },
  { id: "home-zoeken", deck: "a0-a1-07", nl: "zoeken", gloss: { en: "to look for", es: "buscar", nl: "proberen iets te vinden" }, example: "Ik zoek mijn tas." },
  { id: "home-daar", deck: "a0-a1-07", nl: "daar", gloss: { en: "there", es: "allí", nl: "op de plek die niet dichtbij is" }, example: "Mijn tas is daar." },

  // ── A1 · First steps · Polite phrases ────────────────────────────────────
  { id: "polite-pardon", deck: "a0-a1-08", nl: "pardon", gloss: { en: "excuse me / sorry", es: "perdón", nl: "om aandacht te vragen of om iets niet begrepen te hebben" }, example: "Pardon, kunt u dat herhalen?" },
  { id: "polite-danku", deck: "a0-a1-08", nl: "dank u wel", gloss: { en: "thank you very much (formal)", es: "muchas gracias (formal)", nl: "zeer beleefd bedanken" }, example: "Dank u wel, tot ziens!" },
  { id: "polite-magik", deck: "a0-a1-08", nl: "mag ik", gloss: { en: "may I", es: "puedo (permiso)", nl: "om iets vriendelijk te vragen" }, example: "Mag ik een koffie?" },
  { id: "polite-vragen", deck: "a0-a1-08", nl: "vragen", gloss: { en: "to ask", es: "preguntar", nl: "iets willen weten" }, example: "Mag ik een vraag stellen?" },
  { id: "polite-praten", deck: "a0-a1-08", nl: "praten", gloss: { en: "to talk", es: "hablar / conversar", nl: "iets zeggen en horen met iemand" }, example: "Wij praten Nederlands." },
  { id: "polite-luisteren", deck: "a0-a1-08", nl: "luisteren", gloss: { en: "to listen", es: "escuchar", nl: "aandacht geven aan wat je hoort" }, example: "Ik luister naar de leraar." },
  { id: "polite-herhalen", deck: "a0-a1-08", nl: "herhalen", gloss: { en: "to repeat", es: "repetir", nl: "nog een keer zeggen" }, example: "Kunt u dat herhalen, alsjeblieft?" },
  { id: "polite-langzaam", deck: "a0-a1-08", nl: "langzaam", gloss: { en: "slow", es: "lento", nl: "niet snel" }, example: "Spreek alsjeblieft langzaam." },
  { id: "polite-totsnel", deck: "a0-a1-08", nl: "tot snel", gloss: { en: "see you soon", es: "hasta pronto", nl: "groet als je iemand binnenkort weer ziet" } },
  { id: "polite-nederlands", deck: "a0-a1-08", nl: "het Nederlands", gloss: { en: "Dutch (the language)", es: "el neerlandés", nl: "de taal die in Nederland en België gesproken wordt" }, example: "Ik spreek een beetje Nederlands." },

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
