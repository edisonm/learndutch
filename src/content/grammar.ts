import type { Localized } from "@/i18n/locales";
import type { UnitId } from "./types";

export type Exercise = {
  prompt: string | Localized<string>;
  options: string[];
  answer: number;
  explanation: Localized<string>;
};

export type Lesson = {
  id: string;
  unit?: UnitId;
  title: Localized<string>;
  rules: Localized<string[]>;
  exercises: Exercise[];
};

const CHOOSE_SENTENCE: Localized<string> = {
  en: "Choose the correct sentence:",
  es: "Elige la oración correcta:",
  nl: "Kies de juiste zin:",
};

export const lessons: Lesson[] = [
  {
    id: "a0-a1-01-zijn-hebben",
    unit: "a0-a1-01",
    title: {
      en: "Personal pronouns: zijn and hebben",
      es: "Pronombres personales: zijn en hebben",
      nl: "Persoonlijke voornaamwoorden: zijn en hebben",
    },
    rules: {
      en: [
        "The personal pronouns are: ik (I), jij/je (you), hij (he), zij (she), het (it), wij/we (we), jullie (you plural), zij (they).",
        "Zijn (to be) is irregular: ik ben, jij bent, hij/zij is, wij/jullie/zij zijn.",
        "Hebben (to have) gets a -t in the singular: ik heb, jij hebt, hij/zij heeft; the plural is simply hebben: wij hebben.",
      ],
      es: [
        "Los pronombres personales son: ik (yo), jij/je (tú), hij (él), zij (ella), het (ello), wij/we (nosotros), jullie (vosotros), zij (ellos).",
        "Zijn (ser/estar) es irregular: ik ben, jij bent, hij/zij is, wij/jullie/zij zijn.",
        "Hebben (tener) recibe una -t en singular: ik heb, jij hebt, hij/zij heeft; el plural es hebben: wij hebben.",
      ],
      nl: [
        "De persoonlijke voornaamwoorden zijn: ik, jij/je, hij, zij, het, wij/we, jullie, zij.",
        "Zijn is onregelmatig: ik ben, jij bent, hij/zij is, wij/jullie/zij zijn.",
        "Hebben krijgt in de enkelvoud een -t: ik heb, jij hebt, hij/zij heeft; het meervoud is gewoon hebben: wij hebben.",
      ],
    },
    exercises: [
      {
        prompt: "Jij ___ mijn buur.",
        options: ["bent", "ben"],
        answer: 0,
        explanation: {
          en: "With jij, zijn becomes bent.",
          es: "Con jij, zijn wordt bent.",
          nl: "Bij jij wordt zijn bent.",
        },
      },
      {
        prompt: "Wij ___ een grote tuin.",
        options: ["hebt", "hebben"],
        answer: 1,
        explanation: {
          en: "With wij (plural), the verb stays hebben; the -t is only for singular subjects.",
          es: "Con wij (plural), el verbo queda hebben; la -t es solo para singular.",
          nl: "Bij wij (meervoud) blijft het werkwoord hebben; de -t is alleen voor enkelvoud.",
        },
      },
      {
        prompt: "Mijn zus ___ een kat.",
        options: ["heeft", "hebben"],
        answer: 0,
        explanation: {
          en: "Mijn zus is one person (zij), so hebben becomes heeft.",
          es: "Mijn zus es una persona (zij), así que hebben wordt heeft.",
          nl: "Mijn zus is één persoon (zij), dus hebben wordt heeft.",
        },
      },
      {
        prompt: "Zij ___ twee kinderen.",
        options: ["heeft", "hebben"],
        answer: 1,
        explanation: {
          en: "Zij (they) is plural, so the verb is hebben, not heeft.",
          es: "Zij (ellos) es plural, así que el verbo es hebben, niet heeft.",
          nl: "Zij (they) is meervoud, dus het werkwoord is hebben, niet heeft.",
        },
      },
      {
        prompt: "Ik ___ geen auto.",
        options: ["heb", "heeft"],
        answer: 0,
        explanation: {
          en: "With ik, hebben stays heb.",
          es: "Con ik, hebben blijft heb.",
          nl: "Bij ik blijft hebben heb.",
        },
      },
    ],
  },
  {
    id: "a0-a1-02-vraagwoorden",
    unit: "a0-a1-02",
    title: {
      en: "Question words: wie, wat, waar, hoe",
      es: "Palabras interrogativas: wie, wat, waar, hoe",
      nl: "Vraagwoorden: wie, wat, waar, hoe",
    },
    rules: {
      en: [
        "Question words ask for information: wie (who), wat (what), waar (where), hoe (how), hoe oud (how old), hoe laat (what time).",
        "A question with a question word keeps the verb in second position: Waar woont jij? Hoe heet je?",
        "A yes/no question starts with the verb: Woon jij in Amsterdam?",
      ],
      es: [
        "Las palabras interrogativas piden información: wie (quién), wat (qué), waar (dónde), hoe (cómo), hoe oud (cuántos años), hoe laat (qué hora).",
        "Una pregunta con palabra interrogativa mantiene el verbo en segunda posición: Waar woont jij? Hoe heet je?",
        "Una pregunta de sí/no empieza con el verbo: Woon jij in Amsterdam?",
      ],
      nl: [
        "Vraagwoorden vragen informatie: wie, wat, waar, hoe, hoe oud, hoe laat.",
        "Een vraag met een vraagwoord houdt het werkwoord op de tweede plaats: Waar woont jij? Hoe heet je?",
        "Een ja/nee-vraag begint met het werkwoord: Woon jij in Amsterdam?",
      ],
    },
    exercises: [
      {
        prompt: "___ heet jij?",
        options: ["Hoe", "Wat"],
        answer: 0,
        explanation: {
          en: "Hoe heet jij? is the fixed way to ask someone's name.",
          es: "Hoe heet jij? es la forma fija de preguntar el nombre de alguien.",
          nl: "Hoe heet jij? is de vaste manier om naar iemands naam te vragen.",
        },
      },
      {
        prompt: "___ woont jij?",
        options: ["Wat", "Waar"],
        answer: 1,
        explanation: {
          en: "Waar asks about a place: waar = where.",
          es: "Waar pregunta por un lugar: waar = dónde.",
          nl: "Waar vraagt naar een plek: waar = where.",
        },
      },
      {
        prompt: "___ oud bent u?",
        options: ["Hoe", "Wie"],
        answer: 0,
        explanation: {
          en: "Hoe oud bent u? asks about age.",
          es: "Hoe oud bent u? pregunta por la edad.",
          nl: "Hoe oud bent u? vraagt naar de leeftijd.",
        },
      },
      {
        prompt: "___ laat is het?",
        options: ["Wat", "Hoe"],
        answer: 1,
        explanation: {
          en: "Hoe laat is het? asks the time.",
          es: "Hoe laat is het? pregunta la hora.",
          nl: "Hoe laat is het? vraagt naar de tijd.",
        },
      },
      {
        prompt: "___ is dit?",
        options: ["Wat", "Hoe"],
        answer: 0,
        explanation: {
          en: "Wat asks about a thing: wat = what.",
          es: "Wat pregunta por una cosa: wat = qué.",
          nl: "Wat vraagt naar een ding: wat = what.",
        },
      },
    ],
  },
  {
    id: "a0-a1-05-tegenwoordige-tijd",
    unit: "a0-a1-05",
    title: {
      en: "Present tense: the -t on the verb",
      es: "Presente: la -t del verbo",
      nl: "Tegenwoordige tijd: de -t op het werkwoord",
    },
    rules: {
      en: [
        "With ik, wij, jullie and zij (they) the verb stays in its base form: ik drink, wij kopen.",
        "With jij/je and hij/zij/het the verb gets a -t: jij drinkt, hij koopt.",
        "The base form (infinitive) usually ends in -en: drinken → jij drinkt.",
      ],
      es: [
        "Con ik, wij, jullie y zij (ellos) el verbo queda en su forma base: ik drink, wij kopen.",
        "Con jij/je y hij/zij/het el verbo recibe una -t: jij drinkt, hij koopt.",
        "La forma base (infinitivo) suele acabar en -en: drinken → jij drinkt.",
      ],
      nl: [
        "Bij ik, wij, jullie en zij (they) blijft het werkwoord in de basisvorm: ik drink, wij kopen.",
        "Bij jij/je en hij/zij/het krijgt het werkwoord een -t: jij drinkt, hij koopt.",
        "De basisvorm (infinitief) eindigt meestal op -en: drinken → jij drinkt.",
      ],
    },
    exercises: [
      {
        prompt: "Jij ___ water.",
        options: ["drinkt", "drinken"],
        answer: 0,
        explanation: {
          en: "With jij the verb gets -t: drinken → jij drinkt.",
          es: "Con jij el verbo recibe -t: drinken → jij drinkt.",
          nl: "Bij jij krijgt het werkwoord -t: drinken → jij drinkt.",
        },
      },
      {
        prompt: "Wij ___ brood.",
        options: ["koopt", "kopen"],
        answer: 1,
        explanation: {
          en: "With wij there is no -t: wij kopen.",
          es: "Con wij no hay -t: wij kopen.",
          nl: "Bij wij komt er geen -t: wij kopen.",
        },
      },
      {
        prompt: "Hij ___ koffie.",
        options: ["drinkt", "drink"],
        answer: 0,
        explanation: {
          en: "With hij the verb gets -t: hij drinkt.",
          es: "Con hij el verbo recibe -t: hij drinkt.",
          nl: "Bij hij krijgt het werkwoord -t: hij drinkt.",
        },
      },
      {
        prompt: "Ik ___ water.",
        options: ["drink", "drinkt"],
        answer: 0,
        explanation: {
          en: "With ik there is no -t: ik drink.",
          es: "Con ik no hay -t: ik drink.",
          nl: "Bij ik komt er geen -t: ik drink.",
        },
      },
      {
        prompt: "Wij ___ geen vlees.",
        options: ["eet", "eten"],
        answer: 1,
        explanation: {
          en: "With wij there is no -t: wij eten.",
          es: "Con wij no hay -t: wij eten.",
          nl: "Bij wij komt er geen -t: wij eten.",
        },
      },
    ],
  },
  {
    id: "a0-a1-07-de-en-het",
    unit: "a0-a1-07",
    title: {
      en: "Articles: de and het",
      es: "Artículos: de en het",
      nl: "Lidwoorden: de en het",
    },
    rules: {
      en: [
        "Dutch nouns have a gender: de-words take \"de\" and het-words take \"het\": de tafel, het bed.",
        "There is no simple rule; learn the article together with the noun: de sleutel, het raam.",
        "Useful hints: most nouns ending in -er are de-words (de bakker), and small nouns ending in -je or -tje are het-words (het biertje).",
      ],
      es: [
        "Los sustantivos neerlandeses tienen género: las palabras de llevan \"de\" y las het llevan \"het\": de tafel, het bed.",
        "No hay una regla sencilla; aprende el artículo junto al sustantivo: de sleutel, het raam.",
        "Pistas útiles: la mayoría de los sustantivos en -er son de (de bakker), y los sustantivos pequeños en -je o -tje son het (het biertje).",
      ],
      nl: [
        "Nederlandse zelfstandige naamwoorden hebben een geslacht: de-woorden krijgen \"de\" en het-woorden krijgen \"het\": de tafel, het bed.",
        "Er is geen eenvoudige regel; leer het lidwoord bij het zelfstandig naamwoord: de sleutel, het raam.",
        "Handige tips: woorden op -er zijn meestal de-woorden (de bakker), en kleine woorden op -je of -tje zijn het-woorden (het biertje).",
      ],
    },
    exercises: [
      {
        prompt: "___ tafel",
        options: ["De", "Het"],
        answer: 0,
        explanation: {
          en: "Tafel is a de-word: de tafel.",
          es: "Tafel lleva de: de tafel.",
          nl: "Tafel is een de-woord: de tafel.",
        },
      },
      {
        prompt: "___ raam",
        options: ["Het", "De"],
        answer: 0,
        explanation: {
          en: "Raam is a het-word: het raam.",
          es: "Raam lleva het: het raam.",
          nl: "Raam is een het-woord: het raam.",
        },
      },
      {
        prompt: "___ bed",
        options: ["De", "Het"],
        answer: 1,
        explanation: {
          en: "Bed is a het-word: het bed.",
          es: "Bed lleva het: het bed.",
          nl: "Bed is een het-woord: het bed.",
        },
      },
      {
        prompt: "___ sleutel",
        options: ["Het", "De"],
        answer: 1,
        explanation: {
          en: "Sleutel is a de-word: de sleutel.",
          es: "Sleutel lleva de: de sleutel.",
          nl: "Sleutel is een de-woord: de sleutel.",
        },
      },
      {
        prompt: "___ deur",
        options: ["De", "Het"],
        answer: 0,
        explanation: {
          en: "Deur is a de-word: de deur.",
          es: "Deur lleva de: de deur.",
          nl: "Deur is een de-woord: de deur.",
        },
      },
    ],
  },
  {
    id: "a0-a1-08-vriendelijk-vragen",
    unit: "a0-a1-08",
    title: {
      en: "Asking politely: mag ik…?",
      es: "Pedir con cortesía: mag ik…?",
      nl: "Vriendelijk vragen: mag ik…?",
    },
    rules: {
      en: [
        "To ask for something politely use \"mag ik…?\" (may I…?) or \"Ik wil… graag\" (I would like…): Mag ik een koffie? Ik wil een koffie, graag.",
        "Add alsjeblieft (please) to make a request friendly: Een brood, alsjeblieft.",
        "When you refuse something, say \"Nee, dank je.\" (No, thank you.)",
      ],
      es: [
        "Para pedir algo con cortesía usa \"mag ik…?\" (puedo…) o \"Ik wil… graag\" (quiero…): Mag ik een koffie? Ik wil een koffie, graag.",
        "Añade alsjeblieft (por favor) para pedir de forma amable: Een brood, alsjeblieft.",
        "Cuando rechaces algo, di: \"Nee, dank je.\" (No, gracias.)",
      ],
      nl: [
        "Om iets vriendelijk te vragen gebruik je \"mag ik…?\" of \"Ik wil… graag\": Mag ik een koffie? Ik wil een koffie, graag.",
        "Voeg alsjeblieft toe om vriendelijk te vragen: Een brood, alsjeblieft.",
        "Als je iets weigert, zeg dan: \"Nee, dank je.\"",
      ],
    },
    exercises: [
      {
        prompt: "___ ik een koffie?",
        options: ["Moet", "Mag"],
        answer: 1,
        explanation: {
          en: "Mag ik…? is the polite way to ask for something.",
          es: "Mag ik…? es la forma cortés de pedir algo.",
          nl: "Mag ik…? is de vriendelijke manier om iets te vragen.",
        },
      },
      {
        prompt: "Ik wil een thee, ___.",
        options: ["sorry", "graag"],
        answer: 1,
        explanation: {
          en: "Ik wil… graag means \"I would like…\".",
          es: "Ik wil… graag significa \"quiero… (con gusto)\".",
          nl: "Ik wil… graag betekent \"ik wil graag…\".",
        },
      },
      {
        prompt: "Een brood, ___!",
        options: ["alsjeblieft", "pardon"],
        answer: 0,
        explanation: {
          en: "Alsjeblieft makes the request friendly.",
          es: "Alsjeblieft hace la petición amable.",
          nl: "Alsjeblieft maakt de vraag vriendelijk.",
        },
      },
      {
        prompt: "Nee, ___ je.",
        options: ["dank", "sorry"],
        answer: 0,
        explanation: {
          en: "Nee, dank je. is the polite way to refuse.",
          es: "Nee, dank je. es la forma cortés de rechazar.",
          nl: "Nee, dank je. is de vriendelijke manier om iets te weigeren.",
        },
      },
      {
        prompt: "___ u dat herhalen, alsjeblieft?",
        options: ["Kunt", "Kunnen"],
        answer: 0,
        explanation: {
          en: "With u the verb is kunt: Kunt u…?",
          es: "Con u el verbo es kunt: Kunt u…?",
          nl: "Bij u is het werkwoord kunt: Kunt u…?",
        },
      },
    ],
  },
  {
    id: "a1-a2-01-woordvolgorde",
    unit: "a1-a2-01",
    title: {
      en: "De hoofdzin: word order",
      es: "La oración principal: orden",
      nl: "De hoofdzin: woordvolgorde",
    },
    rules: {
      en: [
        "In a main clause the conjugated verb is the second element: Ik woon in Utrecht.",
        "If another word starts the sentence, the subject comes after the verb: In Utrecht woon ik. Morgen ga ik naar school.",
        "A yes/no question starts with the verb: Woon jij in Utrecht? A wh-question keeps the verb in second position: Waar woon jij?",
      ],
      es: [
        "En una oración principal el verbo conjugado es el segundo elemento: Ik woon in Utrecht.",
        "Si otra palabra abre la oración, el sujeto va después del verbo: In Utrecht woon ik. Morgen ga ik naar school.",
        "Una pregunta de sí/no empieza con el verbo: Woon jij in Utrecht? Una pregunta con palabra interrogativa mantiene el verbo en segunda posición: Waar woon jij?",
      ],
      nl: [
        "In een hoofdzin staat het vervoegde werkwoord op de tweede plaats: Ik woon in Utrecht.",
        "Begint de zin met een ander woord, dan komt het onderwerp na het werkwoord: In Utrecht woon ik. Morgen ga ik naar school.",
        "Een ja/nee-vraag begint met het werkwoord: Woon jij in Utrecht? Een vraag met een vraagwoord houdt het werkwoord op de tweede plaats: Waar woon jij?",
      ],
    },
    exercises: [
      {
        prompt: "___ in Utrecht.",
        options: ["Ik woon", "Woon ik"],
        answer: 0,
        explanation: {
          en: "A statement starts with the subject, followed by the verb.",
          es: "Una afirmación empieza con el sujeto, seguido del verbo.",
          nl: "Een mededeling begint met het onderwerp, gevolgd door het werkwoord.",
        },
      },
      {
        prompt: "Morgen ___ naar Amsterdam.",
        options: ["ga ik", "ik ga"],
        answer: 0,
        explanation: {
          en: "After the time word morgen, the subject comes after the verb: ga ik.",
          es: "Después de la palabra de tiempo morgen, el sujeto va después del verbo: ga ik.",
          nl: "Na het tijdwoord morgen komt het onderwerp na het werkwoord: ga ik.",
        },
      },
      {
        prompt: "Waar ___?",
        options: ["woon je", "je woont"],
        answer: 0,
        explanation: {
          en: "After a question word, the verb stays in second position: waar woon je.",
          es: "Después de una palabra interrogativa, el verbo sigue en segunda posición: waar woon je.",
          nl: "Na een vraagwoord blijft het werkwoord op de tweede plaats: waar woon je.",
        },
      },
      {
        prompt: "___ jij morgen naar de les?",
        options: ["Ga", "Gaat"],
        answer: 0,
        explanation: {
          en: "A yes/no question starts with the verb; with jij the form is ga, without -t.",
          es: "Una pregunta de sí/no empieza con el verbo; con jij la forma es ga, sin -t.",
          nl: "Een ja/nee-vraag begint met het werkwoord; bij jij is de vorm ga, zonder -t.",
        },
      },
      {
        prompt: "In Utrecht ___ elke dag.",
        options: ["fiets ik", "ik fiets"],
        answer: 0,
        explanation: {
          en: "When the sentence starts with a place, the subject comes after the verb: fiets ik.",
          es: "Cuando la oración empieza con un lugar, el sujeto va después del verbo: fiets ik.",
          nl: "Als de zin met een plaats begint, komt het onderwerp na het werkwoord: fiets ik.",
        },
      },
    ],
  },
  {
    id: "a1-a2-10-conjuncties",
    unit: "a1-a2-10",
    title: {
      en: "Conjuncties: en, maar, of, want, dus",
      es: "Conjunciones: en, maar, of, want, dus",
      nl: "Conjuncties: en, maar, of, want, dus",
    },
    rules: {
      en: [
        "Coordinating conjunctions (en, maar, of, want, dus) join two main clauses without changing the word order.",
        "Want gives a reason, dus gives a result, maar gives a contrast and of gives a choice.",
        "Do not confuse want (coordinating) with omdat (subordinating, verb to the end): Ik ben thuis, want ik ben ziek. Ik ben thuis, omdat ik ziek ben.",
      ],
      es: [
        "Las conjunciones coordinantes (en, maar, of, want, dus) unen dos oraciones principales sin cambiar el orden.",
        "Want indica una causa, dus un resultado, maar un contraste y of una elección.",
        "No confundas want (coordinante) con omdat (subordinante, verbo al final): Ik ben thuis, want ik ben ziek. Ik ben thuis, omdat ik ziek ben.",
      ],
      nl: [
        "Nevenordnende voegwoorden (en, maar, of, want, dus) verbinden twee hoofdzinnen zonder de woordvolgorde te veranderen.",
        "Want geeft een reden, dus geeft een gevolg, maar geeft een tegenstelling en of geeft een keuze.",
        "Verwar want niet met omdat (onderschikkend, werkwoord naar het eind): Ik ben thuis, want ik ben ziek. Ik ben thuis, omdat ik ziek ben.",
      ],
    },
    exercises: [
      {
        prompt: "Ik blijf thuis, ___ ik ben ziek.",
        options: ["want", "omdat"],
        answer: 0,
        explanation: {
          en: "Want keeps the normal order of a main clause: ik ben ziek.",
          es: "Want mantiene el orden normal de una oración principal: ik ben ziek.",
          nl: "Want houdt de normale volgorde van een hoofdzin: ik ben ziek.",
        },
      },
      {
        prompt: "Het regent, ___ ik neem een paraplu.",
        options: ["dus", "maar"],
        answer: 0,
        explanation: {
          en: "Dus introduces the result: it rains, so I take an umbrella.",
          es: "Dus introduce el resultado: llueve, así que tomo un paraguas.",
          nl: "Dus geeft het gevolg aan: het regent, dus ik neem een paraplu.",
        },
      },
      {
        prompt: "Wil je koffie ___ thee?",
        options: ["of", "en"],
        answer: 0,
        explanation: {
          en: "Of expresses a choice: coffee or tea.",
          es: "Of expresa una elección: café o té.",
          nl: "Of geeft een keuze aan: koffie of thee.",
        },
      },
      {
        prompt: "Hij is moe, ___ hij gaat naar bed.",
        options: ["dus", "want"],
        answer: 0,
        explanation: {
          en: "Dus introduces the result: he is tired, so he goes to bed.",
          es: "Dus introduce el resultado: está cansado, así que se va a la cama.",
          nl: "Dus geeft het gevolg aan: hij is moe, dus hij gaat naar bed.",
        },
      },
      {
        prompt: "Het is duur, ___ ik koop het toch.",
        options: ["maar", "want"],
        answer: 0,
        explanation: {
          en: "Maar introduces a contrast: it is expensive, but I am buying it anyway.",
          es: "Maar introduce un contraste: es caro, pero lo compro igual.",
          nl: "Maar geeft een tegenstelling aan: het is duur, maar ik koop het toch.",
        },
      },
    ],
  },
  {
    id: "a2-b1-05-om-te",
    unit: "a2-b1-05",
    title: {
      en: "Om te + infinitief",
      es: "Om te + infinitivo",
      nl: "Om te + infinitief",
    },
    rules: {
      en: [
        "Use om ... te + infinitive to express a purpose: Ik ga naar de markt om groenten te kopen.",
        "With separable verbs, te goes between the prefix and the verb: om de computer op te starten.",
        "The subject of both parts is usually the same. With a different subject, use zodat + a subordinate clause.",
      ],
      es: [
        "Usa om ... te + infinitivo para expresar un propósito: Ik ga naar de markt om groenten te kopen.",
        "Con verbos separables, te va entre el prefijo y el verbo: om de computer op te starten.",
        "Normalmente el sujeto de las dos partes es el mismo. Con otro sujeto se usa zodat + una oración subordinada.",
      ],
      nl: [
        "Gebruik om ... te + infinitief om een doel aan te geven: Ik ga naar de markt om groenten te kopen.",
        "Bij scheidbare werkwoorden staat te tussen het voorvoegsel en het werkwoord: om de computer op te starten.",
        "Het onderwerp van beide delen is meestal hetzelfde. Bij een ander onderwerp gebruik je zodat + een bijzin.",
      ],
    },
    exercises: [
      {
        prompt: "Ik ga naar de markt ___ groenten.",
        options: ["om te kopen", "om kopen"],
        answer: 0,
        explanation: {
          en: "The purpose construction needs om + te before the infinitive.",
          es: "La construcción de propósito necesita om + te antes del infinitivo.",
          nl: "De doelconstructie heeft om + te voor de infinitief nodig.",
        },
      },
      {
        prompt: "Zij leert Nederlands ___ in Nederland te werken.",
        options: ["om", "voor"],
        answer: 0,
        explanation: {
          en: "Dutch uses om ... te, not voor ... te, for a purpose.",
          es: "El neerlandés usa om ... te, no voor ... te, para un propósito.",
          nl: "Het Nederlands gebruikt om ... te, niet voor ... te, voor een doel.",
        },
      },
      {
        prompt: "___ de les te volgen, moet je je inschrijven.",
        options: ["Om", "Voor"],
        answer: 0,
        explanation: {
          en: "The purpose clause can start the sentence with Om.",
          es: "La oración de propósito puede empezar con Om.",
          nl: "De doelzin kan met Om beginnen.",
        },
      },
      {
        prompt: "Zij probeert de computer ___.",
        options: ["op te starten", "te opstarten"],
        answer: 0,
        explanation: {
          en: "With a separable verb, te comes between the prefix op and the verb starten.",
          es: "Con un verbo separable, te va entre el prefijo op y el verbo starten.",
          nl: "Bij een scheidbaar werkwoord staat te tussen het voorvoegsel op en het werkwoord starten.",
        },
      },
      {
        prompt: "Zij gaat naar de winkel ___ brood te kopen.",
        options: ["om", "voor"],
        answer: 0,
        explanation: {
          en: "A purpose is expressed with om ... te: om brood te kopen.",
          es: "Un propósito se expresa con om ... te: om brood te kopen.",
          nl: "Een doel geef je aan met om ... te: om brood te kopen.",
        },
      },
    ],
  },
  {
    id: "a2-b1-02-zou",
    unit: "a2-b1-02",
    title: {
      en: "Zou(den) (1): polite requests",
      es: "Zou(den) (1): peticiones corteses",
      nl: "Zou(den) (1): beleefde verzoeken",
    },
    rules: {
      en: [
        "Zou/zouden is the past tense of zullen, but it is often used to make a request sound polite: Zou je mij kunnen helpen?",
        "Use zou ik ...? for a polite offer or permission: Zou ik een glas water mogen?",
        "Use zouden we ...? for a suggestion: Zouden we vanavond uit eten gaan?",
      ],
      es: [
        "Zou/zouden es el pasado de zullen, pero se usa a menudo para que una petición suene cortés: Zou je mij kunnen helpen?",
        "Usa zou ik ...? para una oferta o un permiso cortés: Zou ik een glas water mogen?",
        "Usa zouden we ...? para una sugerencia: Zouden we vanavond uit eten gaan?",
      ],
      nl: [
        "Zou/zouden is de verleden tijd van zullen, maar wordt vaak gebruikt om een verzoek beleefd te maken: Zou je mij kunnen helpen?",
        "Gebruik zou ik ...? voor een beleefd aanbod of toestemming: Zou ik een glas water mogen?",
        "Gebruik zouden we ...? voor een voorstel: Zouden we vanavond uit eten gaan?",
      ],
    },
    exercises: [
      {
        prompt: "___ je mij misschien kunnen helpen?",
        options: ["Zou", "Zal"],
        answer: 0,
        explanation: {
          en: "Zou makes the request polite and less direct than zal.",
          es: "Zou hace la petición cortés y menos directa que zal.",
          nl: "Zou maakt het verzoek beleefd en minder direct dan zal.",
        },
      },
      {
        prompt: "___ ik uw menukaart mogen zien?",
        options: ["Zou", "Zal"],
        answer: 0,
        explanation: {
          en: "Zou ik ... mogen is the polite way to ask for permission.",
          es: "Zou ik ... mogen es la forma cortés de pedir permiso.",
          nl: "Zou ik ... mogen is de beleefde manier om toestemming te vragen.",
        },
      },
      {
        prompt: "___ we morgen samen lunchen?",
        options: ["Zouden", "Zullen"],
        answer: 0,
        explanation: {
          en: "Zouden we ...? turns the idea into a friendly suggestion.",
          es: "Zouden we ...? convierte la idea en una sugerencia amable.",
          nl: "Zouden we ...? maakt van het idee een vriendelijk voorstel.",
        },
      },
      {
        prompt: "Het ___ morgen kunnen regenen.",
        options: ["zou", "zouden"],
        answer: 0,
        explanation: {
          en: "Het is singular, so the form is zou.",
          es: "Het es singular, así que la forma es zou.",
          nl: "Het is enkelvoud, dus de vorm is zou.",
        },
      },
      {
        prompt: "___ ik u iets te drinken aanbieden?",
        options: ["Zou", "Zal"],
        answer: 0,
        explanation: {
          en: "Zou ik ...? is a polite way to make an offer.",
          es: "Zou ik ...? es una forma cortés de hacer una oferta.",
          nl: "Zou ik ...? is een beleefde manier om iets aan te bieden.",
        },
      },
    ],
  },
  {
    id: "a2-b1-07-indirecte-rede",
    unit: "a2-b1-07",
    title: {
      en: "Indirecte rede: statements and questions",
      es: "Estilo indirecto: afirmaciones y preguntas",
      nl: "Indirecte rede: mededelingen en vragen",
    },
    rules: {
      en: [
        "For indirect statements, use dat and put the conjugated verb at the end: Hij zegt dat hij moe is.",
        "For indirect yes/no questions, use of: Ik vraag of je komt.",
        "For indirect wh-questions, keep the question word but use normal word order: Ik vraag waar je woont.",
      ],
      es: [
        "Para las afirmaciones indirectas se usa dat y el verbo conjugado va al final: Hij zegt dat hij moe is.",
        "Para las preguntas indirectas de sí/no se usa of: Ik vraag of je komt.",
        "Para las preguntas indirectas con palabra interrogativa se mantiene la palabra y se usa el orden normal: Ik vraag waar je woont.",
      ],
      nl: [
        "Bij indirecte mededelingen gebruik je dat en staat het vervoegde werkwoord aan het eind: Hij zegt dat hij moe is.",
        "Bij indirecte ja/nee-vragen gebruik je of: Ik vraag of je komt.",
        "Bij indirecte vraagwoorden behoud je het vraagwoord, maar gebruik je de normale volgorde: Ik vraag waar je woont.",
      ],
    },
    exercises: [
      {
        prompt: "Hij zegt ___ hij morgen komt.",
        options: ["dat", "of"],
        answer: 0,
        explanation: {
          en: "A statement becomes an indirect statement with dat.",
          es: "Una afirmación se convierte en indirecta con dat.",
          nl: "Een mededeling wordt een indirecte mededeling met dat.",
        },
      },
      {
        prompt: "Zij vraagt ___ ik mee wil gaan.",
        options: ["of", "dat"],
        answer: 0,
        explanation: {
          en: "An indirect yes/no question uses of.",
          es: "Una pregunta indirecta de sí/no usa of.",
          nl: "Een indirecte ja/nee-vraag gebruikt of.",
        },
      },
      {
        prompt: "Ik vraag waar ___.",
        options: ["hij woont", "woont hij"],
        answer: 0,
        explanation: {
          en: "In an indirect question the word order is normal: subject before verb.",
          es: "En una pregunta indirecta el orden es normal: sujeto antes del verbo.",
          nl: "In een indirecte vraag is de volgorde normaal: onderwerp voor werkwoord.",
        },
      },
      {
        prompt: "De leraar zei ___ we moesten wachten.",
        options: ["dat", "of"],
        answer: 0,
        explanation: {
          en: "The teacher made a statement, so use dat.",
          es: "El profesor hizo una afirmación, así que se usa dat.",
          nl: "De leraar deed een mededeling, dus je gebruikt dat.",
        },
      },
      {
        prompt: "Ik weet niet ___ hij woont.",
        options: ["waar", "dat"],
        answer: 0,
        explanation: {
          en: "An indirect wh-question keeps the question word: waar hij woont.",
          es: "Una pregunta indirecta con palabra interrogativa mantiene la palabra: waar hij woont.",
          nl: "Een indirecte vraag met een vraagwoord behoudt het vraagwoord: waar hij woont.",
        },
      },
    ],
  },
  {
    id: "a1-a2-05-scheidbare-werkwoorden",
    unit: "a1-a2-05",
    title: {
      en: "Scheidbare werkwoorden",
      es: "Verbos separables",
      nl: "Scheidbare werkwoorden",
    },
    rules: {
      en: [
        "In a main clause a separable verb splits: opbellen → Ik bel je morgen op. The prefix goes to the end.",
        "In a subordinate clause the verb stays together: Ik weet dat hij je morgen opbelt.",
        "With te + infinitive the prefix stays attached before te: Ik probeer je op te bellen.",
      ],
      es: [
        "En una oración principal el verbo separable se divide: opbellen → Ik bel je morgen op. El prefijo va al final.",
        "En una oración subordinada el verbo permanece unido: Ik weet dat hij je morgen opbelt.",
        "Con te + infinitivo el prefijo va delante de te: Ik probeer je op te bellen.",
      ],
      nl: [
        "In een hoofdzin valt een scheidbaar werkwoord uiteen: opbellen → Ik bel je morgen op. Het voorvoegsel gaat naar het eind.",
        "In een bijzin blijft het werkwoord bij elkaar: Ik weet dat hij je morgen opbelt.",
        "Bij te + infinitief blijft het voorvoegsel voor te staan: Ik probeer je op te bellen.",
      ],
    },
    exercises: [
      {
        prompt: CHOOSE_SENTENCE,
        options: ["Ik bel mijn moeder elke zondag op.", "Ik opbel mijn moeder elke zondag."],
        answer: 0,
        explanation: {
          en: "In a main clause the prefix op goes to the end.",
          es: "En una oración principal el prefijo op va al final.",
          nl: "In een hoofdzin gaat het voorvoegsel op naar het eind.",
        },
      },
      {
        prompt: CHOOSE_SENTENCE,
        options: ["Zij maakt de keuken schoon.", "Zij schoonmaakt de keuken."],
        answer: 0,
        explanation: {
          en: "Schoonmaken splits into schoon and maken in a main clause.",
          es: "Schoonmaken se divide en schoon y maken en una oración principal.",
          nl: "Schoonmaken valt in een hoofdzin uiteen in schoon en maken.",
        },
      },
      {
        prompt: CHOOSE_SENTENCE,
        options: ["Ik weet dat hij mij morgen opbelt.", "Ik weet dat hij mij morgen belt op."],
        answer: 0,
        explanation: {
          en: "In a subordinate clause the separable verb stays together.",
          es: "En una oración subordinada el verbo separable permanece unido.",
          nl: "In een bijzin blijft het scheidbare werkwoord bij elkaar.",
        },
      },
      {
        prompt: CHOOSE_SENTENCE,
        options: ["Ik probeer de computer op te starten.", "Ik probeer de computer te opstarten."],
        answer: 0,
        explanation: {
          en: "With te, the prefix comes before te: op te starten.",
          es: "Con te, el prefijo va antes de te: op te starten.",
          nl: "Bij te staat het voorvoegsel voor te: op te starten.",
        },
      },
      {
        prompt: CHOOSE_SENTENCE,
        options: ["Wij doen de lichten om tien uur uit.", "Wij uitdoen de lichten om tien uur."],
        answer: 0,
        explanation: {
          en: "In a main clause the prefix uit goes to the end.",
          es: "En una oración principal el prefijo uit va al final.",
          nl: "In een hoofdzin gaat het voorvoegsel uit naar het eind.",
        },
      },
    ],
  },
  {
    id: "a2-b1-01-werkwoordstijden",
    unit: "a2-b1-01",
    title: {
      en: "Werkwoordstijden: present, past, perfect",
      es: "Tiempos verbales: presente, pasado, perfecto",
      nl: "Werkwoordstijden: tegenwoordig, verleden, voltooid",
    },
    rules: {
      en: [
        "Use the present for facts and routines: Ik werk elke dag. Zij woont in Utrecht.",
        "Use the simple past (imperfect) for events in the past, especially in writing: Gisteren ging ik naar de film.",
        "Use the perfect (hebben/zijn + past participle) for finished actions in speech. Movement or change verbs take zijn: Ik ben naar huis gegaan.",
      ],
      es: [
        "Usa el presente para hechos y rutinas: Ik werk elke dag. Zij woont in Utrecht.",
        "Usa el pasado simple (imperfecto) para eventos pasados, sobre todo por escrito: Gisteren ging ik naar de film.",
        "Usa el perfecto (hebben/zijn + participio) para acciones terminadas en el habla. Los verbos de movimiento o cambio llevan zijn: Ik ben naar huis gegaan.",
      ],
      nl: [
        "Gebruik de tegenwoordige tijd voor feiten en routines: Ik werk elke dag. Zij woont in Utrecht.",
        "Gebruik de onvoltooid verleden tijd voor gebeurtenissen in het verleden, vooral in schrijftaal: Gisteren ging ik naar de film.",
        "Gebruik de voltooide tijd (hebben/zijn + voltooid deelwoord) voor afgeronde acties in spreektaal. Bewegings- of veranderingswerkwoorden krijgen zijn: Ik ben naar huis gegaan.",
      ],
    },
    exercises: [
      {
        prompt: "Gisteren ___ ik naar de film.",
        options: ["ging", "ga"],
        answer: 0,
        explanation: {
          en: "Gisteren points to the past, so use the simple past ging.",
          es: "Gisteren indica pasado, así que se usa el pasado simple ging.",
          nl: "Gisteren wijst op het verleden, dus je gebruikt de verleden tijd ging.",
        },
      },
      {
        prompt: "Ik ___ nog nooit in Parijs geweest.",
        options: ["ben", "heb"],
        answer: 0,
        explanation: {
          en: "Geweest (from zijn) takes zijn: ik ben geweest.",
          es: "Geweest (de zijn) lleva zijn: ik ben geweest.",
          nl: "Geweest (van zijn) krijgt zijn: ik ben geweest.",
        },
      },
      {
        prompt: "Zij ___ elke ochtend om zeven uur op.",
        options: ["staat", "stond"],
        answer: 0,
        explanation: {
          en: "Elke ochtend is a routine, so use the present staat.",
          es: "Elke ochtend es una rutina, así que se usa el presente staat.",
          nl: "Elke ochtend is een routine, dus je gebruikt de tegenwoordige tijd staat.",
        },
      },
      {
        prompt: "Wij ___ vorige week een huis gekocht.",
        options: ["hebben", "zijn"],
        answer: 0,
        explanation: {
          en: "Kopen takes hebben in the perfect tense: wij hebben gekocht.",
          es: "Kopen lleva hebben en el perfecto: wij hebben gekocht.",
          nl: "Kopen krijgt hebben in de voltooide tijd: wij hebben gekocht.",
        },
      },
      {
        prompt: "Zij ___ gisteren naar huis gegaan.",
        options: ["is", "heeft"],
        answer: 0,
        explanation: {
          en: "Gaan is a movement verb, so the perfect tense uses zijn: zij is gegaan.",
          es: "Gaan es un verbo de movimiento, así que el perfecto usa zijn: zij is gegaan.",
          nl: "Gaan is een bewegingswerkwoord, dus de voltooide tijd gebruikt zijn: zij is gegaan.",
        },
      },
    ],
  },
  {
    id: "a2-b1-06-zou",
    unit: "a2-b1-06",
    title: {
      en: "Zou(den) (2): hypotheticals",
      es: "Zou(den) (2): hipótesis",
      nl: "Zou(den) (2): hypothetische situaties",
    },
    rules: {
      en: [
        "Zou(den) + infinitive describes an unreal or imagined situation: Als ik rijk was, zou ik een huis kopen.",
        "In a hypothetical condition, use was/waren or had/hatten: Als ik tijd had, ging ik mee.",
        "Zou kunnen, zou moeten and zou mogen express possibility, advice and permission: Je zou een dokter moeten bellen.",
      ],
      es: [
        "Zou(den) + infinitivo describe una situación irreal o imaginada: Als ik rijk was, zou ik een huis kopen.",
        "En una condición hipotética se usa was/waren o had/hatten: Als ik tijd had, ging ik mee.",
        "Zou kunnen, zou moeten y zou mogen expresan posibilidad, consejo y permiso: Je zou een dokter moeten bellen.",
      ],
      nl: [
        "Zou(den) + infinitief beschrijft een onwerkelijke of denkbeeldige situatie: Als ik rijk was, zou ik een huis kopen.",
        "In een hypothetische voorwaarde gebruik je was/waren of had/hatten: Als ik tijd had, ging ik mee.",
        "Zou kunnen, zou moeten en zou mogen geven mogelijkheid, advies en toestemming aan: Je zou een dokter moeten bellen.",
      ],
    },
    exercises: [
      {
        prompt: "Als ik tijd had, ___ ik naar de film gaan.",
        options: ["zou", "zal"],
        answer: 0,
        explanation: {
          en: "The imagined situation takes zou + infinitive.",
          es: "La situación imaginada lleva zou + infinitivo.",
          nl: "De denkbeeldige situatie krijgt zou + infinitief.",
        },
      },
      {
        prompt: "Als ik rijk ___, kocht ik een boot.",
        options: ["was", "ben"],
        answer: 0,
        explanation: {
          en: "A hypothetical condition uses the past form was.",
          es: "Una condición hipotética usa la forma pasada was.",
          nl: "Een hypothetische voorwaarde gebruikt de verleden vorm was.",
        },
      },
      {
        prompt: "Je ___ meer moeten slapen.",
        options: ["zou", "zal"],
        answer: 0,
        explanation: {
          en: "Zou moeten gives friendly advice.",
          es: "Zou moeten da un consejo amable.",
          nl: "Zou moeten geeft een vriendelijk advies.",
        },
      },
      {
        prompt: "Wij ___ graag naar Italië gaan, maar we hebben geen geld.",
        options: ["zouden", "zullen"],
        answer: 0,
        explanation: {
          en: "The wish is unreal, so use zouden with wij.",
          es: "El deseo es irreal, así que se usa zouden con wij.",
          nl: "De wens is onwerkelijk, dus je gebruikt zouden bij wij.",
        },
      },
      {
        prompt: "Als wij meer geld hadden, ___ we een huis kopen.",
        options: ["zouden", "zullen"],
        answer: 0,
        explanation: {
          en: "The hypothetical result with wij takes zouden + infinitive.",
          es: "El resultado hipotético con wij lleva zouden + infinitivo.",
          nl: "Het hypothetische gevolg met wij krijgt zouden + infinitief.",
        },
      },
    ],
  },
  {
    id: "a2-b1-04-relatief-die-dat",
    unit: "a2-b1-04",
    title: {
      en: "Relatief pronomen: die / dat",
      es: "Pronombre relativo: die / dat",
      nl: "Relatief pronomen: die / dat",
    },
    rules: {
      en: [
        "Use die for de-words and plural nouns: de man die daar staat, de kinderen die spelen.",
        "Use dat for het-words: het boek dat ik lees.",
        "The relative clause has normal word order: the conjugated verb comes after the subject and goes to the end if there is an auxiliary.",
      ],
      es: [
        "Usa die con palabras de y con plurales: de man die daar staat, de kinderen die spelen.",
        "Usa dat con palabras het: het boek dat ik lees.",
        "La oración relativa tiene orden normal: el verbo conjugado va después del sujeto y al final si hay un auxiliar.",
      ],
      nl: [
        "Gebruik die bij de-woorden en meervouden: de man die daar staat, de kinderen die spelen.",
        "Gebruik dat bij het-woorden: het boek dat ik lees.",
        "De relatieve bijzin heeft een normale volgorde: het vervoegde werkwoord komt na het onderwerp en gaat naar het eind als er een hulpwerkwoord is.",
      ],
    },
    exercises: [
      {
        prompt: "De vrouw ___ daar woont, is mijn tante.",
        options: ["die", "dat"],
        answer: 0,
        explanation: {
          en: "De vrouw is a de-word, so the relative pronoun is die.",
          es: "De vrouw es una palabra de, así que el pronombre relativo es die.",
          nl: "De vrouw is een de-woord, dus het relatief pronomen is die.",
        },
      },
      {
        prompt: "Het huis ___ ik kocht, is oud.",
        options: ["dat", "die"],
        answer: 0,
        explanation: {
          en: "Het huis is a het-word, so the relative pronoun is dat.",
          es: "Het huis es una palabra het, así que el pronombre relativo es dat.",
          nl: "Het huis is een het-woord, dus het relatief pronomen is dat.",
        },
      },
      {
        prompt: "De kinderen ___ buiten spelen, zijn van de buren.",
        options: ["die", "dat"],
        answer: 0,
        explanation: {
          en: "A plural noun always takes die.",
          es: "Un sustantivo en plural siempre lleva die.",
          nl: "Een meervoud krijgt altijd die.",
        },
      },
      {
        prompt: "De man ___ ik gisteren sprak, was aardig.",
        options: ["die", "dat"],
        answer: 0,
        explanation: {
          en: "De man is a de-word, even when it is the object of the relative clause.",
          es: "De man es una palabra de, incluso cuando es el objeto de la relativa.",
          nl: "De man is een de-woord, ook als het het object van de bijzin is.",
        },
      },
      {
        prompt: "Het kind ___ daar speelt, is mijn neef.",
        options: ["dat", "die"],
        answer: 0,
        explanation: {
          en: "Het kind is a het-word, so the relative pronoun is dat.",
          es: "Het kind es una palabra het, así que el pronombre relativo es dat.",
          nl: "Het kind is een het-woord, dus het relatief pronomen is dat.",
        },
      },
    ],
  },
  {
    id: "a2-b1-08-relatief-waar",
    unit: "a2-b1-08",
    title: {
      en: "Relatief pronomen: waar + prepositie",
      es: "Pronombre relativo: waar + preposición",
      nl: "Relatief pronomen: waar + voorzetsel",
    },
    rules: {
      en: [
        "For things after a preposition, use waar + preposition: het boek waarover ik praat, de tafel waarop het staat.",
        "For people after a preposition, use preposition + wie: de man met wie ik werk.",
        "The preposition stays attached to waar: de pen waarmee ik schrijf.",
      ],
      es: [
        "Para cosas después de una preposición se usa waar + preposición: het boek waarover ik praat, de tafel waarop het staat.",
        "Para personas después de una preposición se usa preposición + wie: de man met wie ik werk.",
        "La preposición va unida a waar: de pen waarmee ik schrijf.",
      ],
      nl: [
        "Bij dingen na een voorzetsel gebruik je waar + voorzetsel: het boek waarover ik praat, de tafel waarop het staat.",
        "Bij personen na een voorzetsel gebruik je voorzetsel + wie: de man met wie ik werk.",
        "Het voorzetsel blijft aan waar vast: de pen waarmee ik schrijf.",
      ],
    },
    exercises: [
      {
        prompt: "De tafel ___ het boek ligt, is oud.",
        options: ["waarop", "op wie"],
        answer: 0,
        explanation: {
          en: "The table is a thing, so use waarop.",
          es: "La mesa es una cosa, así que se usa waarop.",
          nl: "De tafel is een ding, dus je gebruikt waarop.",
        },
      },
      {
        prompt: "De man ___ ik werk, is mijn baas.",
        options: ["met wie", "waarmee"],
        answer: 0,
        explanation: {
          en: "The man is a person, so use met wie.",
          es: "El hombre es una persona, así que se usa met wie.",
          nl: "De man is een persoon, dus je gebruikt met wie.",
        },
      },
      {
        prompt: "Het onderwerp ___ ik praat, is moeilijk.",
        options: ["waarover", "over wie"],
        answer: 0,
        explanation: {
          en: "The subject is a thing, so use waarover.",
          es: "El tema es una cosa, así que se usa waarover.",
          nl: "Het onderwerp is een ding, dus je gebruikt waarover.",
        },
      },
      {
        prompt: "De pen ___ ik schrijf, is blauw.",
        options: ["waarmee", "met wie"],
        answer: 0,
        explanation: {
          en: "The pen is a thing, so use waarmee.",
          es: "El bolígrafo es una cosa, así que se usa waarmee.",
          nl: "De pen is een ding, dus je gebruikt waarmee.",
        },
      },
      {
        prompt: "Het huis ___ ik woon, is oud.",
        options: ["waarin", "in wie"],
        answer: 0,
        explanation: {
          en: "A house is a thing, so in combines with waar: waarin.",
          es: "Una casa es una cosa, así que in se combina con waar: waarin.",
          nl: "Een huis is een ding, dus in combineert met waar: waarin.",
        },
      },
    ],
  },
  {
    id: "b1-b2-01-relatief-wie-wat",
    unit: "b1-b2-01",
    title: {
      en: "Relatief pronomen: wie / wat",
      es: "Pronombre relativo: wie / wat",
      nl: "Relatief pronomen: wie / wat",
    },
    rules: {
      en: [
        "Use wie for people, especially after a preposition: de vriend met wie ik reis. Wie can also mean 'the person who': Wie dat zegt, heeft gelijk.",
        "Use wat after indefinite pronouns (alles, niets, iets) and after superlatives: alles wat hij zegt; het beste wat ik heb gezien.",
        "Wat can also refer to a whole clause: Hij kwam te laat, wat mij irriteerde.",
      ],
      es: [
        "Usa wie para personas, sobre todo después de una preposición: de vriend met wie ik reis. Wie también puede significar 'la persona que': Wie dat zegt, heeft gelijk.",
        "Usa wat después de pronombres indefinidos (alles, niets, iets) y de superlativos: alles wat hij zegt; het beste wat ik heb gezien.",
        "Wat también puede referirse a toda una oración: Hij kwam te laat, wat mij irriteerde.",
      ],
      nl: [
        "Gebruik wie bij personen, vooral na een voorzetsel: de vriend met wie ik reis. Wie kan ook 'degene die' betekenen: Wie dat zegt, heeft gelijk.",
        "Gebruik wat na onbepaalde voornaamwoorden (alles, niets, iets) en na overtreffende trappen: alles wat hij zegt; het beste wat ik heb gezien.",
        "Wat kan ook naar een hele zin verwijzen: Hij kwam te laat, wat mij irriteerde.",
      ],
    },
    exercises: [
      {
        prompt: "Alles ___ hij zegt, is waar.",
        options: ["wat", "dat"],
        answer: 0,
        explanation: {
          en: "After the indefinite pronoun alles, use wat.",
          es: "Después del pronombre indefinido alles se usa wat.",
          nl: "Na het onbepaalde voornaamwoord alles gebruik je wat.",
        },
      },
      {
        prompt: "De vrouw ___ naast mij zit, is mijn zus.",
        options: ["die", "wie"],
        answer: 0,
        explanation: {
          en: "The subject of the relative clause is a de-word, so use die.",
          es: "El sujeto de la relativa es una palabra de, así que se usa die.",
          nl: "Het onderwerp van de bijzin is een de-woord, dus je gebruikt die.",
        },
      },
      {
        prompt: "Dat is het mooiste ___ ik ooit heb gezien.",
        options: ["wat", "dat"],
        answer: 0,
        explanation: {
          en: "After a superlative (het mooiste), use wat.",
          es: "Después de un superlativo (het mooiste) se usa wat.",
          nl: "Na een overtreffende trap (het mooiste) gebruik je wat.",
        },
      },
      {
        prompt: "De collega met ___ ik lunch, is aardig.",
        options: ["wie", "wat"],
        answer: 0,
        explanation: {
          en: "After a preposition, a person takes wie.",
          es: "Después de una preposición, una persona lleva wie.",
          nl: "Na een voorzetsel krijgt een persoon wie.",
        },
      },
      {
        prompt: "Iets ___ mij verraste, gebeurde gisteren.",
        options: ["wat", "dat"],
        answer: 0,
        explanation: {
          en: "After the indefinite pronoun iets, use wat.",
          es: "Después del pronombre indefinido iets se usa wat.",
          nl: "Na het onbepaalde voornaamwoord iets gebruik je wat.",
        },
      },
    ],
  },
  {
    id: "b1-b2-03-relatieve-bijzin",
    unit: "b1-b2-03",
    title: {
      en: "Relatieve bijzin: word order",
      es: "Oración relativa: orden de palabras",
      nl: "Relatieve bijzin: woordvolgorde",
    },
    rules: {
      en: [
        "In a relative clause the conjugated verb goes to the end: de man die in Utrecht woont.",
        "With an auxiliary, the past participle stays at the end together with the auxiliary: het boek dat ik heb gekocht.",
        "The relative pronoun is followed by the subject when it is not the subject itself: het boek dat ik gisteren heb gekocht.",
      ],
      es: [
        "En una oración relativa el verbo conjugado va al final: de man die in Utrecht woont.",
        "Con un auxiliar, el participio queda al final junto al auxiliar: het boek dat ik heb gekocht.",
        "El pronombre relativo va seguido del sujeto cuando no es el sujeto: het boek dat ik gisteren heb gekocht.",
      ],
      nl: [
        "In een relatieve bijzin gaat het vervoegde werkwoord naar het eind: de man die in Utrecht woont.",
        "Met een hulpwerkwoord staat het voltooid deelwoord aan het eind bij het hulpwerkwoord: het boek dat ik heb gekocht.",
        "Na het relatief pronomen komt het onderwerp als dat niet het pronomen zelf is: het boek dat ik gisteren heb gekocht.",
      ],
    },
    exercises: [
      {
        prompt: CHOOSE_SENTENCE,
        options: ["De man die in Utrecht woont, is mijn oom.", "De man die woont in Utrecht, is mijn oom."],
        answer: 0,
        explanation: {
          en: "In the relative clause the verb woont goes to the end.",
          es: "En la oración relativa el verbo woont va al final.",
          nl: "In de bijzin gaat het werkwoord woont naar het eind.",
        },
      },
      {
        prompt: CHOOSE_SENTENCE,
        options: [
          "Het boek dat ik gisteren heb gekocht, is spannend.",
          "Het boek dat ik heb gisteren gekocht, is spannend.",
        ],
        answer: 0,
        explanation: {
          en: "The participle gekocht stays at the end after the auxiliary heb.",
          es: "El participio gekocht queda al final después del auxiliar heb.",
          nl: "Het voltooid deelwoord gekocht staat aan het eind na het hulpwerkwoord heb.",
        },
      },
      {
        prompt: CHOOSE_SENTENCE,
        options: ["De les die wij volgen, is interessant.", "De les die wij volgt, is interessant."],
        answer: 0,
        explanation: {
          en: "Wij is plural, so the verb is volgen.",
          es: "Wij es plural, así que el verbo es volgen.",
          nl: "Wij is meervoud, dus het werkwoord is volgen.",
        },
      },
      {
        prompt: CHOOSE_SENTENCE,
        options: ["Het huis dat wij kopen, is groot.", "Het huis dat wij kopen, groot is."],
        answer: 0,
        explanation: {
          en: "The main clause keeps the verb in second position: is groot.",
          es: "La oración principal mantiene el verbo en segunda posición: is groot.",
          nl: "De hoofdzin houdt het werkwoord op de tweede plaats: is groot.",
        },
      },
      {
        prompt: CHOOSE_SENTENCE,
        options: [
          "De film die wij gisteren hebben gezien, was saai.",
          "De film die wij hebben gisteren gezien, was saai.",
        ],
        answer: 0,
        explanation: {
          en: "In the relative clause gisteren comes before the auxiliary and participle: hebben gezien.",
          es: "En la oración relativa gisteren va antes del auxiliar y el participio: hebben gezien.",
          nl: "In de bijzin staat gisteren voor het hulpwerkwoord en het deelwoord: hebben gezien.",
        },
      },
    ],
  },
  {
    id: "a2-b1-05-werkwoorden-te",
    unit: "a2-b1-05",
    title: {
      en: "Werkwoorden met te",
      es: "Verbos con te",
      nl: "Werkwoorden met te",
    },
    rules: {
      en: [
        "Some verbs take te + infinitive: proberen te, beginnen te, vergeten te, weigeren te, hopen te.",
        "The te-infinitive comes at the end of the sentence: Ik probeer vroeg op te staan.",
        "With separable verbs, te goes between the prefix and the verb: Ik probeer de deur dicht te doen.",
      ],
      es: [
        "Algunos verbos llevan te + infinitivo: proberen te, beginnen te, vergeten te, weigeren te, hopen te.",
        "El infinitivo con te va al final de la oración: Ik probeer vroeg op te staan.",
        "Con verbos separables, te va entre el prefijo y el verbo: Ik probeer de deur dicht te doen.",
      ],
      nl: [
        "Sommige werkwoorden krijgen te + infinitief: proberen te, beginnen te, vergeten te, weigeren te, hopen te.",
        "De te-infinitief staat aan het eind van de zin: Ik probeer vroeg op te staan.",
        "Bij scheidbare werkwoorden staat te tussen het voorvoegsel en het werkwoord: Ik probeer de deur dicht te doen.",
      ],
    },
    exercises: [
      {
        prompt: "Ik probeer elke dag Nederlands ___.",
        options: ["te spreken", "spreken"],
        answer: 0,
        explanation: {
          en: "Proberen takes te + infinitive: proberen te spreken.",
          es: "Proberen lleva te + infinitivo: proberen te spreken.",
          nl: "Proberen krijgt te + infinitief: proberen te spreken.",
        },
      },
      {
        prompt: "Zij vergeet altijd haar sleutels ___.",
        options: ["mee te nemen", "te meenemen"],
        answer: 0,
        explanation: {
          en: "Meenemen is separable, so te comes between mee and nemen.",
          es: "Meenemen es separable, así que te va entre mee y nemen.",
          nl: "Meenemen is scheidbaar, dus te staat tussen mee en nemen.",
        },
      },
      {
        prompt: "Wij beginnen het boek ___.",
        options: ["te lezen", "lezen"],
        answer: 0,
        explanation: {
          en: "Beginnen takes te + infinitive: beginnen te lezen.",
          es: "Beginnen lleva te + infinitivo: beginnen te lezen.",
          nl: "Beginnen krijgt te + infinitief: beginnen te lezen.",
        },
      },
      {
        prompt: "Hij weigert zijn excuses ___.",
        options: ["aan te bieden", "te aanbieden"],
        answer: 0,
        explanation: {
          en: "Aanbieden is separable, so te comes between aan and bieden.",
          es: "Aanbieden es separable, así que te va entre aan y bieden.",
          nl: "Aanbieden is scheidbaar, dus te staat tussen aan en bieden.",
        },
      },
      {
        prompt: "Hij hoopt volgend jaar ___.",
        options: ["te verhuizen", "verhuizen"],
        answer: 0,
        explanation: {
          en: "Hopen takes te + infinitive: hopen te verhuizen.",
          es: "Hopen lleva te + infinitivo: hopen te verhuizen.",
          nl: "Hopen krijgt te + infinitief: hopen te verhuizen.",
        },
      },
    ],
  },
  {
    id: "a2-b1-05-om-te-zonder-te",
    unit: "a2-b1-05",
    title: {
      en: "Om te, zonder te en in plaats van te",
      es: "Om te, zonder te y in plaats van te",
      nl: "Om te, zonder te en in plaats van te",
    },
    rules: {
      en: [
        "Om ... te + infinitive expresses a purpose: Ik leer Nederlands om in Nederland te werken.",
        "Zonder ... te + infinitive means 'without doing': Hij ging weg zonder iets te zeggen.",
        "In plaats van ... te + infinitive means 'instead of doing': In plaats van te klagen, ging hij aan de slag.",
      ],
      es: [
        "Om ... te + infinitivo expresa un propósito: Ik leer Nederlands om in Nederland te werken.",
        "Zonder ... te + infinitivo significa 'sin hacer': Hij ging weg zonder iets te zeggen.",
        "In plaats van ... te + infinitivo significa 'en lugar de hacer': In plaats van te klagen, ging hij aan de slag.",
      ],
      nl: [
        "Om ... te + infinitief geeft een doel aan: Ik leer Nederlands om in Nederland te werken.",
        "Zonder ... te + infinitief betekent 'niet doen': Hij ging weg zonder iets te zeggen.",
        "In plaats van ... te + infinitief betekent 'in de plaats van': In plaats van te klagen, ging hij aan de slag.",
      ],
    },
    exercises: [
      {
        prompt: "Zij ging weg ___ iets te zeggen.",
        options: ["zonder", "om"],
        answer: 0,
        explanation: {
          en: "Zonder ... te means 'without doing'.",
          es: "Zonder ... te significa 'sin hacer'.",
          nl: "Zonder ... te betekent 'niet doen'.",
        },
      },
      {
        prompt: "Ik leer Nederlands ___ in Nederland te werken.",
        options: ["om", "zonder"],
        answer: 0,
        explanation: {
          en: "The purpose is introduced by om ... te.",
          es: "El propósito se introduce con om ... te.",
          nl: "Het doel wordt ingeleid met om ... te.",
        },
      },
      {
        prompt: "Hij bleef thuis ___ te werken.",
        options: ["in plaats van", "zonder"],
        answer: 0,
        explanation: {
          en: "In plaats van ... te means 'instead of doing'.",
          es: "In plaats van ... te significa 'en lugar de hacer'.",
          nl: "In plaats van ... te betekent 'in de plaats van'.",
        },
      },
      {
        prompt: "___ te hebben gegeten, ging hij naar huis.",
        options: ["Na", "Zonder"],
        answer: 0,
        explanation: {
          en: "Na ... te hebben + participle means 'after having done'.",
          es: "Na ... te hebben + participio significa 'después de haber hecho'.",
          nl: "Na ... te hebben + voltooid deelwoord betekent 'nadat hij had gegeten'.",
        },
      },
      {
        prompt: "Wij gingen wandelen ___ te praten.",
        options: ["zonder", "in plaats van"],
        answer: 0,
        explanation: {
          en: "Zonder ... te means 'without doing': without talking.",
          es: "Zonder ... te significa 'sin hacer': sin hablar.",
          nl: "Zonder ... te betekent 'niet doen': zonder te praten.",
        },
      },
    ],
  },
  {
    id: "a2-b1-02-er-1",
    unit: "a2-b1-02",
    title: {
      en: "Er (1): indefinite subject",
      es: "Er (1): sujeto indefinido",
      nl: "Er (1): onbepaald onderwerp",
    },
    rules: {
      en: [
        "Er is a placeholder subject when the real subject is indefinite: Er staat een fiets voor de deur.",
        "The real subject follows the verb, so er itself is not the subject: Er zijn veel studenten in de stad.",
        "Use er is / er zijn to say that something exists: Er is een probleem.",
      ],
      es: [
        "Er es un sujeto de relleno cuando el sujeto real es indefinido: Er staat een fiets voor de deur.",
        "El sujeto real va después del verbo, así que er no es el sujeto: Er zijn veel studenten in de stad.",
        "Usa er is / er zijn para decir que algo existe: Er is een probleem.",
      ],
      nl: [
        "Er is een plaatshouder-onderwerp wanneer het echte onderwerp onbepaald is: Er staat een fiets voor de deur.",
        "Het echte onderwerp volgt het werkwoord, dus er is zelf geen onderwerp: Er zijn veel studenten in de stad.",
        "Gebruik er is / er zijn om te zeggen dat iets bestaat: Er is een probleem.",
      ],
    },
    exercises: [
      {
        prompt: "___ staat een auto voor het huis.",
        options: ["Er", "Het"],
        answer: 0,
        explanation: {
          en: "An indefinite subject (een auto) is introduced by er.",
          es: "Un sujeto indefinido (een auto) se introduce con er.",
          nl: "Een onbepaald onderwerp (een auto) wordt ingeleid met er.",
        },
      },
      {
        prompt: "___ zijn veel mensen op straat.",
        options: ["Er", "Het"],
        answer: 0,
        explanation: {
          en: "Er zijn introduces an indefinite plural subject.",
          es: "Er zijn introduce un sujeto plural indefinido.",
          nl: "Er zijn leidt een onbepaald meervoudig onderwerp in.",
        },
      },
      {
        prompt: "___ is een probleem met de computer.",
        options: ["Er", "Het"],
        answer: 0,
        explanation: {
          en: "Er is states that a problem exists.",
          es: "Er is indica que existe un problema.",
          nl: "Er is geeft aan dat er een probleem bestaat.",
        },
      },
      {
        prompt: "In de klas ___ twintig studenten.",
        options: ["zitten", "zit"],
        answer: 0,
        explanation: {
          en: "The real subject twintig studenten is plural, so the verb is zitten.",
          es: "El sujeto real twintig studenten es plural, así que el verbo es zitten.",
          nl: "Het echte onderwerp twintig studenten is meervoud, dus het werkwoord is zitten.",
        },
      },
      {
        prompt: "___ ligt een boek op tafel.",
        options: ["Er", "Het"],
        answer: 0,
        explanation: {
          en: "An indefinite subject (een boek) is introduced by er.",
          es: "Un sujeto indefinido (een boek) se introduce con er.",
          nl: "Een onbepaald onderwerp (een boek) wordt ingeleid met er.",
        },
      },
    ],
  },
  {
    id: "a2-b1-08-er-2",
    unit: "a2-b1-08",
    title: {
      en: "Er (2): er + preposition",
      es: "Er (2): er + preposición",
      nl: "Er (2): er + voorzetsel",
    },
    rules: {
      en: [
        "Er replaces a thing after a preposition: Ik denk aan het feest → Ik denk eraan.",
        "For people, use the preposition + a pronoun instead: Ik denk aan mijn moeder → Ik denk aan haar.",
        "Er + preposition can also refer to a whole situation: Ik ben er blij mee.",
      ],
      es: [
        "Er sustituye una cosa después de una preposición: Ik denk aan het feest → Ik denk eraan.",
        "Para personas se usa la preposición + un pronombre: Ik denk aan mijn moeder → Ik denk aan haar.",
        "Er + preposición también puede referirse a toda una situación: Ik ben er blij mee.",
      ],
      nl: [
        "Er vervangt een ding na een voorzetsel: Ik denk aan het feest → Ik denk eraan.",
        "Bij personen gebruik je het voorzetsel + een voornaamwoord: Ik denk aan mijn moeder → Ik denk aan haar.",
        "Er + voorzetsel kan ook naar een hele situatie verwijzen: Ik ben er blij mee.",
      ],
    },
    exercises: [
      {
        prompt: "Denk je aan de afspraak? Ja, ik denk ___.",
        options: ["eraan", "aan er"],
        answer: 0,
        explanation: {
          en: "Er and the preposition aan are written as one word: eraan.",
          es: "Er y la preposición aan se escriben juntos: eraan.",
          nl: "Er en het voorzetsel aan worden aan elkaar geschreven: eraan.",
        },
      },
      {
        prompt: "Wacht je op de bus? Ja, ik wacht ___.",
        options: ["erop", "op er"],
        answer: 0,
        explanation: {
          en: "The thing (de bus) is replaced by erop.",
          es: "La cosa (de bus) se sustituye por erop.",
          nl: "Het ding (de bus) wordt vervangen door erop.",
        },
      },
      {
        prompt: "Hij is blij met zijn nieuwe baan. Hij is ___ blij mee.",
        options: ["er", "het"],
        answer: 0,
        explanation: {
          en: "The preposition met combines with er: Hij is er blij mee.",
          es: "La preposición met se combina con er: Hij is er blij mee.",
          nl: "Het voorzetsel met combineert met er: Hij is er blij mee.",
        },
      },
      {
        prompt: "Praat je over je werk? Ja, ik praat ___.",
        options: ["erover", "over er"],
        answer: 0,
        explanation: {
          en: "Er + over becomes erover.",
          es: "Er + over se convierte en erover.",
          nl: "Er + over wordt erover.",
        },
      },
      {
        prompt: "Hij houdt van muziek. Hij houdt ___.",
        options: ["ervan", "van het"],
        answer: 0,
        explanation: {
          en: "Van combines with er: hij houdt ervan.",
          es: "Van se combina con er: hij houdt ervan.",
          nl: "Van combineert met er: hij houdt ervan.",
        },
      },
    ],
  },
  {
    id: "b1-b2-06-er-3",
    unit: "b1-b2-06",
    title: {
      en: "Er (3): place, quantity and fixed expressions",
      es: "Er (3): lugar, cantidad y expresiones fijas",
      nl: "Er (3): plaats, hoeveelheid en vaste uitdrukkingen",
    },
    rules: {
      en: [
        "Er can replace a place: Ik woon in Utrecht → Ik woon er.",
        "Er combines with a number or quantity: Hoeveel boeken heb je? Ik heb er drie.",
        "Er appears in fixed expressions such as er is, er zijn, er gebeurt iets and er komt iemand.",
      ],
      es: [
        "Er puede sustituir un lugar: Ik woon in Utrecht → Ik woon er.",
        "Er se combina con un número o cantidad: Hoeveel boeken heb je? Ik heb er drie.",
        "Er aparece en expresiones fijas como er is, er zijn, er gebeurt iets y er komt iemand.",
      ],
      nl: [
        "Er kan een plaats vervangen: Ik woon in Utrecht → Ik woon er.",
        "Er combineert met een getal of hoeveelheid: Hoeveel boeken heb je? Ik heb er drie.",
        "Er komt voor in vaste uitdrukkingen zoals er is, er zijn, er gebeurt iets en er komt iemand.",
      ],
    },
    exercises: [
      {
        prompt: "Woon je in Amsterdam? Ja, ik woon ___.",
        options: ["er", "daar"],
        answer: 0,
        explanation: {
          en: "Er replaces the place in a neutral answer.",
          es: "Er sustituye el lugar en una respuesta neutra.",
          nl: "Er vervangt de plaats in een neutraal antwoord.",
        },
      },
      {
        prompt: "Hoeveel kinderen heb je? Ik heb ___ twee.",
        options: ["er", "ze"],
        answer: 0,
        explanation: {
          en: "Er is used together with a quantity: ik heb er twee.",
          es: "Er se usa junto con una cantidad: ik heb er twee.",
          nl: "Er wordt samen met een hoeveelheid gebruikt: ik heb er twee.",
        },
      },
      {
        prompt: "___ gebeurt iets vreemds in de buurt.",
        options: ["Er", "Het"],
        answer: 0,
        explanation: {
          en: "Er gebeurt iets is a fixed expression with an indefinite subject.",
          es: "Er gebeurt iets es una expresión fija con sujeto indefinido.",
          nl: "Er gebeurt iets is een vaste uitdrukking met een onbepaald onderwerp.",
        },
      },
      {
        prompt: "Ik heb geen tijd, maar ik maak ___ tijd voor.",
        options: ["er", "het"],
        answer: 0,
        explanation: {
          en: "Er refers to the activity or situation: ik maak er tijd voor.",
          es: "Er se refiere a la actividad o situación: ik maak er tijd voor.",
          nl: "Er verwijst naar de activiteit of situatie: ik maak er tijd voor.",
        },
      },
      {
        prompt: "___ komt iemand naar de deur.",
        options: ["Er", "Het"],
        answer: 0,
        explanation: {
          en: "Er komt iemand is a fixed expression with an indefinite subject.",
          es: "Er komt iemand es una expresión fija con sujeto indefinido.",
          nl: "Er komt iemand is een vaste uitdrukking met een onbepaald onderwerp.",
        },
      },
    ],
  },
  {
    id: "b1-b2-04-zou-3",
    unit: "b1-b2-04",
    title: {
      en: "Zou(den) (3): past hypotheticals",
      es: "Zou(den) (3): hipótesis pasadas",
      nl: "Zou(den) (3): hypothetisch verleden",
    },
    rules: {
      en: [
        "For an unreal past situation, use had/was + zou hebben + past participle: Als ik harder had gewerkt, zou ik de baan hebben gekregen.",
        "The order zou hebben + participle is common; formal Dutch sometimes places the participle first.",
        "Zou(den) also softens a statement or gives advice: Dat zou ik niet doen.",
      ],
      es: [
        "Para una situación pasada irreal se usa had/was + zou hebben + participio: Als ik harder had gewerkt, zou ik de baan hebben gekregen.",
        "El orden zou hebben + participio es habitual; el neerlandés formal a veces coloca el participio primero.",
        "Zou(den) también suaviza una afirmación o da un consejo: Dat zou ik niet doen.",
      ],
      nl: [
        "Voor een onwerkelijke situatie in het verleden gebruik je had/was + zou hebben + voltooid deelwoord: Als ik harder had gewerkt, zou ik de baan hebben gekregen.",
        "De volgorde zou hebben + deelwoord is gebruikelijk; formeel Nederlands zet het deelwoord soms vooraan.",
        "Zou(den) verzacht ook een uitspraak of geeft een advies: Dat zou ik niet doen.",
      ],
    },
    exercises: [
      {
        prompt: "Als ik het geweten ___, had ik je gebeld.",
        options: ["had", "heb"],
        answer: 0,
        explanation: {
          en: "An unreal past condition uses had: als ik het geweten had.",
          es: "Una condición pasada irreal usa had: als ik het geweten had.",
          nl: "Een onwerkelijke voorwaarde in het verleden gebruikt had: als ik het geweten had.",
        },
      },
      {
        prompt: "Als zij eerder was vertrokken, ___ ze de trein hebben gehaald.",
        options: ["zou", "zal"],
        answer: 0,
        explanation: {
          en: "The result of the unreal condition takes zou + hebben + participle.",
          es: "El resultado de la condición irreal lleva zou + hebben + participio.",
          nl: "Het gevolg van de onwerkelijke voorwaarde krijgt zou + hebben + deelwoord.",
        },
      },
      {
        prompt: "Dat ___ ik niet doen, als ik jou was.",
        options: ["zou", "zal"],
        answer: 0,
        explanation: {
          en: "Zou + infinitive gives gentle advice about an imagined situation.",
          es: "Zou + infinitivo da un consejo suave sobre una situación imaginada.",
          nl: "Zou + infinitief geeft een zacht advies over een denkbeeldige situatie.",
        },
      },
      {
        prompt: "Wij ___ graag gekomen zijn, maar we waren ziek.",
        options: ["zouden", "zullen"],
        answer: 0,
        explanation: {
          en: "The unreal past wish uses zouden with wij.",
          es: "El deseo pasado irreal usa zouden con wij.",
          nl: "De onwerkelijke wens in het verleden gebruikt zouden bij wij.",
        },
      },
      {
        prompt: "Ik ___ dat niet gedaan hebben.",
        options: ["zou", "zal"],
        answer: 0,
        explanation: {
          en: "An unreal past situation uses zou + hebben + participle.",
          es: "Una situación pasada irreal usa zou + hebben + participio.",
          nl: "Een onwerkelijke situatie in het verleden gebruikt zou + hebben + deelwoord.",
        },
      },
    ],
  },
  {
    id: "b1-b2-01-passief-1",
    unit: "b1-b2-01",
    title: {
      en: "Passieve zinnen: present",
      es: "Oraciones pasivas: presente",
      nl: "Passieve zinnen: tegenwoordige tijd",
    },
    rules: {
      en: [
        "The passive present is formed with worden + past participle: Het huis wordt gebouwd.",
        "The object of the active sentence becomes the subject; the agent can be added with door: Het boek wordt door de leraar geschreven.",
        "The past participle goes to the end of the sentence.",
      ],
      es: [
        "El pasivo presente se forma con worden + participio: Het huis wordt gebouwd.",
        "El objeto de la oración activa pasa a ser el sujeto; el agente se añade con door: Het boek wordt door de leraar geschreven.",
        "El participio va al final de la oración.",
      ],
      nl: [
        "De lijdende vorm in de tegenwoordige tijd wordt gevormd met worden + voltooid deelwoord: Het huis wordt gebouwd.",
        "Het object van de actieve zin wordt het onderwerp; de handelende persoon kun je met door toevoegen: Het boek wordt door de leraar geschreven.",
        "Het voltooid deelwoord staat aan het eind van de zin.",
      ],
    },
    exercises: [
      {
        prompt: "Het huis ___ elke dag schoongemaakt.",
        options: ["wordt", "is"],
        answer: 0,
        explanation: {
          en: "Elke dag is a routine, so the passive present with wordt is correct.",
          es: "Elke dag es una rutina, así que el pasivo presente con wordt es correcto.",
          nl: "Elke dag is een routine, dus de lijdende tegenwoordige tijd met wordt is juist.",
        },
      },
      {
        prompt: "De brieven ___ morgen verstuurd.",
        options: ["worden", "zijn"],
        answer: 0,
        explanation: {
          en: "De brieven is plural, so the passive present uses worden.",
          es: "De brieven es plural, así que el pasivo presente usa worden.",
          nl: "De brieven is meervoud, dus de lijdende tegenwoordige tijd gebruikt worden.",
        },
      },
      {
        prompt: "De koffie ___ door de ober gebracht.",
        options: ["wordt", "is"],
        answer: 0,
        explanation: {
          en: "The present passive with an agent uses wordt + participle.",
          es: "El pasivo presente con agente usa wordt + participio.",
          nl: "De lijdende tegenwoordige tijd met een handelende persoon gebruikt wordt + deelwoord.",
        },
      },
      {
        prompt: "In Nederland ___ veel fietsen gebruikt.",
        options: ["worden", "zijn"],
        answer: 0,
        explanation: {
          en: "Veel fietsen is plural, so use worden.",
          es: "Veel fietsen es plural, así que se usa worden.",
          nl: "Veel fietsen is meervoud, dus je gebruikt worden.",
        },
      },
      {
        prompt: "Bij ons ___ het afval elke dinsdag opgehaald.",
        options: ["wordt", "worden"],
        answer: 0,
        explanation: {
          en: "Het afval is singular, so the passive present uses wordt.",
          es: "Het afval es singular, así que el pasivo presente usa wordt.",
          nl: "Het afval is enkelvoud, dus de lijdende tegenwoordige tijd gebruikt wordt.",
        },
      },
    ],
  },
  {
    id: "b1-b2-03-passief-2",
    unit: "b1-b2-03",
    title: {
      en: "Passieve zinnen: past and modals",
      es: "Oraciones pasivas: pasado y modales",
      nl: "Passieve zinnen: verleden tijd en modale werkwoorden",
    },
    rules: {
      en: [
        "The passive past is formed with werd/werden + past participle: Het huis werd gisteren gebouwd.",
        "The perfect passive uses zijn + past participle: Het huis is gisteren gebouwd.",
        "With a modal verb, the passive uses modal + worden + participle: Het huis moet vandaag gebouwd worden.",
      ],
      es: [
        "El pasivo pasado se forma con werd/werden + participio: Het huis werd gisteren gebouwd.",
        "El pasivo perfecto usa zijn + participio: Het huis is gisteren gebouwd.",
        "Con un verbo modal, el pasivo usa modal + worden + participio: Het huis moet vandaag gebouwd worden.",
      ],
      nl: [
        "De lijdende verleden tijd wordt gevormd met werd/werden + voltooid deelwoord: Het huis werd gisteren gebouwd.",
        "De voltooide lijdende vorm gebruikt zijn + voltooid deelwoord: Het huis is gisteren gebouwd.",
        "Met een modaal werkwoord gebruik je modaal + worden + deelwoord: Het huis moet vandaag gebouwd worden.",
      ],
    },
    exercises: [
      {
        prompt: "Het rapport ___ gisteren geschreven.",
        options: ["werd", "wordt"],
        answer: 0,
        explanation: {
          en: "Gisteren points to the past, so use werd.",
          es: "Gisteren indica pasado, así que se usa werd.",
          nl: "Gisteren wijst op het verleden, dus je gebruikt werd.",
        },
      },
      {
        prompt: "De auto's ___ vorige week verkocht.",
        options: ["werden", "worden"],
        answer: 0,
        explanation: {
          en: "De auto's is plural and vorige week is past, so use werden.",
          es: "De auto's es plural y vorige week es pasado, así que se usa werden.",
          nl: "De auto's is meervoud en vorige week is verleden tijd, dus je gebruikt werden.",
        },
      },
      {
        prompt: "Het huis ___ vorig jaar gebouwd.",
        options: ["is", "wordt"],
        answer: 0,
        explanation: {
          en: "The perfect passive uses zijn: het huis is gebouwd.",
          es: "El pasivo perfecto usa zijn: het huis is gebouwd.",
          nl: "De voltooide lijdende vorm gebruikt zijn: het huis is gebouwd.",
        },
      },
      {
        prompt: "De rekening moet vandaag ___.",
        options: ["betaald worden", "betalen worden"],
        answer: 0,
        explanation: {
          en: "The passive needs the past participle betaald, not the infinitive betalen.",
          es: "El pasivo necesita el participio betaald, no el infinitivo betalen.",
          nl: "De lijdende vorm heeft het voltooid deelwoord betaald nodig, niet de infinitief betalen.",
        },
      },
      {
        prompt: "De uitnodigingen ___ vorige week verstuurd.",
        options: ["zijn", "worden"],
        answer: 0,
        explanation: {
          en: "The perfect passive uses zijn: de uitnodigingen zijn verstuurd.",
          es: "El pasivo perfecto usa zijn: de uitnodigingen zijn verstuurd.",
          nl: "De voltooide lijdende vorm gebruikt zijn: de uitnodigingen zijn verstuurd.",
        },
      },
    ],
  },
  {
    id: "a1-a2-09-bijvoeglijke-naamwoorden",
    unit: "a1-a2-09",
    title: {
      en: "Bijvoeglijke naamwoorden",
      es: "Adjetivos",
      nl: "Bijvoeglijke naamwoorden",
    },
    rules: {
      en: [
        "An adjective before a de-word or plural noun gets -e: de rode auto, de grote huizen.",
        "After een with a het-word, the adjective has no -e: een groot huis. After het it does get -e: het grote huis.",
        "An adjective after zijn or worden has no -e: Het huis is groot.",
      ],
      es: [
        "Un adjetivo delante de una palabra de o de un plural lleva -e: de rode auto, de grote huizen.",
        "Después de een con una palabra het, el adjetivo no lleva -e: een groot huis. Después de het sí lleva -e: het grote huis.",
        "Un adjetivo después de zijn o worden no lleva -e: Het huis is groot.",
      ],
      nl: [
        "Een bijvoeglijk naamwoord voor een de-woord of meervoud krijgt -e: de rode auto, de grote huizen.",
        "Na een bij een het-woord krijgt het bijvoeglijk naamwoord geen -e: een groot huis. Na het wel: het grote huis.",
        "Een bijvoeglijk naamwoord na zijn of worden krijgt geen -e: Het huis is groot.",
      ],
    },
    exercises: [
      {
        prompt: "Een ___ huis.",
        options: ["groot", "grote"],
        answer: 0,
        explanation: {
          en: "Huis is a het-word after een, so the adjective has no -e.",
          es: "Huis es una palabra het después de een, así que el adjetivo no lleva -e.",
          nl: "Huis is een het-woord na een, dus het bijvoeglijk naamwoord krijgt geen -e.",
        },
      },
      {
        prompt: "De ___ auto.",
        options: ["rode", "rood"],
        answer: 0,
        explanation: {
          en: "Auto is a de-word, so the adjective gets -e.",
          es: "Auto es una palabra de, así que el adjetivo lleva -e.",
          nl: "Auto is een de-woord, dus het bijvoeglijk naamwoord krijgt -e.",
        },
      },
      {
        prompt: "Het ___ boek.",
        options: ["grote", "groot"],
        answer: 0,
        explanation: {
          en: "After het, the adjective always gets -e.",
          es: "Después de het, el adjetivo siempre lleva -e.",
          nl: "Na het krijgt het bijvoeglijk naamwoord altijd -e.",
        },
      },
      {
        prompt: "De huizen zijn ___.",
        options: ["oud", "oude"],
        answer: 0,
        explanation: {
          en: "After zijn, the adjective is predicative and has no -e.",
          es: "Después de zijn, el adjetivo es predicativo y no lleva -e.",
          nl: "Na zijn staat het bijvoeglijk naamwoord predicatief en krijgt het geen -e.",
        },
      },
      {
        prompt: "De ___ fietsen.",
        options: ["nieuwe", "nieuw"],
        answer: 0,
        explanation: {
          en: "A plural noun takes the adjective with -e: de nieuwe fietsen.",
          es: "Un sustantivo en plural lleva el adjetivo con -e: de nieuwe fietsen.",
          nl: "Een meervoudig zelfstandig naamwoord krijgt het bijvoeglijk naamwoord met -e: de nieuwe fietsen.",
        },
      },
    ],
  },
  {
    id: "a1-a2-03-vergelijkingen",
    unit: "a1-a2-03",
    title: {
      en: "Vergelijkingen",
      es: "Comparaciones",
      nl: "Vergelijkingen",
    },
    rules: {
      en: [
        "The comparative is adjective + -er + dan: groter dan, mooier dan.",
        "The superlative is het + adjective + -ste: het grootste, het mooiste.",
        "Some forms are irregular: goed → beter → best, veel → meer → meest, weinig → minder → minst.",
      ],
      es: [
        "El comparativo es adjetivo + -er + dan: groter dan, mooier dan.",
        "El superlativo es het + adjetivo + -ste: het grootste, het mooiste.",
        "Algunas formas son irregulares: goed → beter → best, veel → meer → meest, weinig → minder → minst.",
      ],
      nl: [
        "De vergrotende trap is bijvoeglijk naamwoord + -er + dan: groter dan, mooier dan.",
        "De overtreffende trap is het + bijvoeglijk naamwoord + -ste: het grootste, het mooiste.",
        "Sommige vormen zijn onregelmatig: goed → beter → best, veel → meer → meest, weinig → minder → minst.",
      ],
    },
    exercises: [
      {
        prompt: "Dit schilderij is ___ dan dat.",
        options: ["mooier", "mooist"],
        answer: 0,
        explanation: {
          en: "A comparison with dan uses the comparative mooier.",
          es: "Una comparación con dan usa el comparativo mooier.",
          nl: "Een vergelijking met dan gebruikt de vergrotende trap mooier.",
        },
      },
      {
        prompt: "Het is het ___ museum van de stad.",
        options: ["grootste", "groter"],
        answer: 0,
        explanation: {
          en: "The superlative with het is grootste.",
          es: "El superlativo con het es grootste.",
          nl: "De overtreffende trap met het is grootste.",
        },
      },
      {
        prompt: "Zij is ___ dan haar zus.",
        options: ["beter", "goed"],
        answer: 0,
        explanation: {
          en: "The comparative of goed is irregular: beter.",
          es: "El comparativo de goed es irregular: beter.",
          nl: "De vergrotende trap van goed is onregelmatig: beter.",
        },
      },
      {
        prompt: "Dit is het ___ boek dat ik heb gelezen.",
        options: ["beste", "beter"],
        answer: 0,
        explanation: {
          en: "The superlative of goed is best, with -e: het beste boek.",
          es: "El superlativo de goed es best, con -e: het beste boek.",
          nl: "De overtreffende trap van goed is best, met -e: het beste boek.",
        },
      },
      {
        prompt: "Zij heeft ___ tijd dan ik.",
        options: ["minder", "weinig"],
        answer: 0,
        explanation: {
          en: "The comparative of weinig is irregular: minder.",
          es: "El comparativo de weinig es irregular: minder.",
          nl: "De vergrotende trap van weinig is onregelmatig: minder.",
        },
      },
    ],
  },
];
