import type { Localized } from "@/i18n/locales";
import type { BandId, Unit, UnitId } from "./types";

const loc = (en: string, es: string, nl: string): Localized<string> => ({ en, es, nl });

/**
 * Original CEFR-based curriculum.
 *
 * The order is a language-learning progression, not the table of contents of
 * any published course. Units may be reordered or extended without breaking
 * stored progress as long as ids stay stable.
 */
export const units: Unit[] = [
  // ── A1 · First steps ─────────────────────────────────────────────────────
  {
    id: "a0-a1-01",
    band: "a0-a1",
    level: "A1",
    number: 1,
    title: loc("Hello!", "¡Hola!", "Hallo!"),
    summary: loc(
      "Greet people, say your name and ask how someone is.",
      "Saluda a la gente, di tu nombre y pregunta cómo está alguien.",
      "Groet mensen, zeg je naam en vraag hoe het met iemand gaat.",
    ),
    canDo: [
      loc("Greet someone and say goodbye.", "Saluda a alguien y despídete.", "Groet iemand en zeg tot ziens."),
      loc("Say your name and ask for someone's name.", "Di tu nombre y pregunta el nombre de alguien.", "Zeg je naam en vraag naar iemands naam."),
      loc("Ask how someone is and answer simply.", "Pregunta cómo está alguien y responde de forma sencilla.", "Vraag hoe het met iemand gaat en antwoord eenvoudig."),
    ],
    grammar: ["Persoonlijke voornaamwoorden", "Zijn en hebben", "Hoofdzin en vraag"],
    situations: [
      "Meeting a new neighbour for the first time",
      "A first day at a Dutch language class",
      "Saying goodbye to a colleague",
    ],
  },
  {
    id: "a0-a1-02",
    band: "a0-a1",
    level: "A1",
    number: 2,
    title: loc("Numbers and letters", "Números y letras", "Getallen en letters"),
    summary: loc(
      "Count, give your phone number and spell your name.",
      "Cuenta, di tu número de teléfono y deletrea tu nombre.",
      "Tel af, geef je telefoonnummer en spell je naam.",
    ),
    canDo: [
      loc("Count from zero to twenty.", "Cuenta de cero a veinte.", "Tel van nul tot twintig."),
      loc("Give your phone number.", "Di tu número de teléfono.", "Geef je telefoonnummer."),
      loc("Spell your name letter by letter.", "Deletrea tu nombre letra por letra.", "Spell je naam letter voor letter."),
    ],
    grammar: ["Getallen en telefoonnummers", "Vraagwoorden: wie, wat, hoe", "Spellen"],
    situations: [
      "Giving your phone number at the doctor's office",
      "Spelling your name at the town hall",
      "Reading a house number on an envelope",
    ],
  },
  {
    id: "a0-a1-03",
    band: "a0-a1",
    level: "A1",
    number: 3,
    title: loc("Family and people", "Familia y personas", "Familie en mensen"),
    summary: loc(
      "Talk about your family and describe the people around you.",
      "Habla de tu familia y describe a las personas a tu alrededor.",
      "Vertel over je familie en beschrijf de mensen om je heen.",
    ),
    canDo: [
      loc("Name the members of your family.", "Nombra a los miembros de tu familia.", "Noem de leden van je familie."),
      loc("Say who someone is in your family.", "Di quién es alguien en tu familia.", "Zeg wie iemand in je familie is."),
      loc("Describe a person in one simple sentence.", "Describe a una persona en una frase sencilla.", "Beschrijf iemand in één eenvoudige zin."),
    ],
    grammar: ["Bezittelijke voornaamwoorden: mijn, zijn, haar", "De en het", "Meervoud: -en, -s"],
    situations: [
      "Showing photos of your family to a friend",
      "Meeting your partner's parents",
      "Talking about children at school pickup",
    ],
  },
  {
    id: "a0-a1-04",
    band: "a0-a1",
    level: "A1",
    number: 4,
    title: loc("Days, colours and time", "Días, colores y hora", "Dagen, kleuren en tijd"),
    summary: loc(
      "Say which day it is, name colours and tell simple times.",
      "Di qué día es, nombra colores y da horas sencillas.",
      "Zeg welke dag het is, noem kleuren en vertel eenvoudige tijden.",
    ),
    canDo: [
      loc("Name the days of the week.", "Nombra los días de la semana.", "Noem de dagen van de week."),
      loc("Say what day it is today.", "Di qué día es hoy.", "Zeg welke dag het vandaag is."),
      loc("Tell a simple time.", "Da una hora sencilla.", "Vertel een eenvoudige tijd."),
    ],
    grammar: ["De dagen van de week", "Teltijden", "Kleurnamen"],
    situations: [
      "Making an appointment with the doctor",
      "Choosing clothes by colour in a shop",
      "Asking what time a lesson starts",
    ],
  },
  {
    id: "a0-a1-05",
    band: "a0-a1",
    level: "A1",
    number: 5,
    title: loc("Food and drink", "Comida y bebida", "Eten en drinken"),
    summary: loc(
      "Name common foods and drinks and say what you like.",
      "Nombra alimentos y bebidas comunes y di lo que te gusta.",
      "Noem gangbaar eten en drinken en zeg wat je lekker vindt.",
    ),
    canDo: [
      loc("Name common foods and drinks.", "Nombra alimentos y bebidas comunes.", "Noem gangbaar eten en drinken."),
      loc("Order something simply in a café.", "Pide algo sencillamente en un café.", "Bestel iets eenvoudig in een café."),
      loc("Say what you like and what you dislike.", "Di lo que te gusta y lo que no.", "Zeg wat je lekker vindt en wat niet."),
    ],
    grammar: ["Tegenwoordige tijd: -t op het werkwoord", "Graag en alsjeblieft", "En en of"],
    situations: [
      "Buying bread at the bakery",
      "Ordering a coffee with a friend",
      "Choosing a snack for a picnic",
    ],
  },
  {
    id: "a0-a1-06",
    band: "a0-a1",
    level: "A1",
    number: 6,
    title: loc("At the shop", "En la tienda", "In de winkel"),
    summary: loc(
      "Buy everyday items, ask prices and pay.",
      "Compra artículos cotidianos, pregunta precios y paga.",
      "Koop dagelijkse dingen, vraag naar prijzen en betaal.",
    ),
    canDo: [
      loc("Ask for an item and its price.", "Pide un artículo y su precio.", "Vraag naar een artikel en de prijs."),
      loc("Understand simple shop phrases.", "Entiende frases sencillas de tienda.", "Begrijp eenvoudige winkelzinnen."),
      loc("Pay and ask for a receipt.", "Paga y pide un recibo.", "Betaal en vraag een bon."),
    ],
    grammar: ["Prijzen en geld", "Vragen: wat kost…?", "Kopen en betalen"],
    situations: [
      "Buying vegetables at the market",
      "Asking for milk at the supermarket",
      "Paying at the checkout",
    ],
  },
  {
    id: "a0-a1-07",
    band: "a0-a1",
    level: "A1",
    number: 7,
    title: loc("Home and things", "Casa y objetos", "Huis en dingen"),
    summary: loc(
      "Name things at home and say where they are.",
      "Nombra objetos de la casa y di dónde están.",
      "Noem dingen in huis en zeg waar ze zijn.",
    ),
    canDo: [
      loc("Name common objects at home.", "Nombra objetos comunes de la casa.", "Noem gangbare dingen in huis."),
      loc("Point at something and name it.", "Señala algo y nómbralo.", "Wijs naar iets en noem het."),
      loc("Say where something is.", "Di dónde está algo.", "Zeg waar iets is."),
    ],
    grammar: ["De en het bij huisraad", "Hier en daar", "Werkwoorden: zijn en staan"],
    situations: [
      "Looking for the keys before leaving",
      "Packing a suitcase for a trip",
      "Describing a missing item to a friend",
    ],
  },
  {
    id: "a0-a1-08",
    band: "a0-a1",
    level: "A1",
    number: 8,
    title: loc("Polite phrases", "Frases de cortesía", "Vriendelijke zinnen"),
    summary: loc(
      "Use everyday polite phrases to ask for things and be kind.",
      "Usa frases cotidianas de cortesía para pedir cosas y ser amable.",
      "Gebruik dagelijkse vriendelijke zinnen om dingen te vragen en vriendelijk te zijn.",
    ),
    canDo: [
      loc("Use please, thank you and excuse me.", "Usa por favor, gracias y perdón.", "Gebruik alsjeblieft, dank je en pardon."),
      loc("Ask for something politely.", "Pide algo de forma cortés.", "Vraag iets op een vriendelijke manier."),
      loc("Understand simple polite questions like “May I…?”.", "Entiende preguntas corteses sencillas como “¿Puedo…?”.", "Begrijp eenvoudige beleefde vragen als “Mag ik…?”."),
    ],
    grammar: ["Vragen: mag ik…?", "U en je", "Dank en verontschuldigingen"],
    situations: [
      "Asking a passer-by to repeat something",
      "Thanking the bus driver",
      "Ordering water in a restaurant",
    ],
  },

  // ── A1 → A2 ──────────────────────────────────────────────────────────────
  {
    id: "a1-a2-01",
    band: "a1-a2",
    level: "A2",
    number: 1,
    title: loc("Introductions", "Presentaciones", "Kennismaken"),
    summary: loc(
      "Introduce yourself, say where you come from and ask simple personal questions.",
      "Preséntate, di de dónde vienes y haz preguntas personales sencillas.",
      "Stel jezelf voor, zeg waar je vandaan komt en stel eenvoudige persoonlijke vragen.",
    ),
    canDo: [
      loc("Introduce yourself and say where you come from.", "Preséntate y di de dónde vienes.", "Stel jezelf voor en vertel waar je vandaan komt."),
      loc("Ask and answer simple questions about name, age and family.", "Haz y responde preguntas sencillas sobre nombre, edad y familia.", "Stel en beantwoord eenvoudige vragen over naam, leeftijd en familie."),
      loc("Keep a short conversation going with simple questions.", "Mantén una conversación breve con preguntas sencillas.", "Houd een kort gesprek gaande met eenvoudige vragen."),
    ],
    grammar: ["Woordvolgorde in de hoofdzin", "Ja/nee-vragen en vraagwoorden", "Persoonlijke voornaamwoorden"],
    situations: [
      "A first meeting at a language café",
      "Registering at the town hall",
      "A short phone call to make an appointment",
    ],
  },
  {
    id: "a1-a2-02",
    band: "a1-a2",
    level: "A2",
    number: 2,
    title: loc("Housing", "Vivienda", "Wonen"),
    summary: loc(
      "Talk about your home, rooms, rent and neighbours.",
      "Habla de tu casa, las habitaciones, el alquiler y los vecinos.",
      "Praat over je huis, kamers, huur en buren.",
    ),
    canDo: [
      loc("Describe your home and the rooms in it.", "Describe tu casa y sus habitaciones.", "Beschrijf je huis en de kamers."),
      loc("Ask about rent, bills and house rules.", "Pregunta por el alquiler, las facturas y las normas de la casa.", "Vraag naar huur, rekeningen en huisregels."),
      loc("Report a simple problem to a landlord.", "Comunica un problema sencillo al casero.", "Meld een eenvoudig probleem aan de verhuurder."),
    ],
    grammar: ["Lidwoorden de en het", "Plaatsbepalingen", "Er + plaats"],
    situations: [
      "Viewing a rental apartment",
      "A broken heater in winter",
      "Meeting a new neighbour",
    ],
  },
  {
    id: "a1-a2-03",
    band: "a1-a2",
    level: "A2",
    number: 3,
    title: loc("Shopping", "Compras", "Boodschappen"),
    summary: loc(
      "Compare products, ask prices and make choices in a shop.",
      "Compara productos, pregunta precios y toma decisiones en la tienda.",
      "Vergelijk producten, vraag prijzen en maak keuzes in de winkel.",
    ),
    canDo: [
      loc("Explain what you are looking for and ask for help.", "Explica lo que buscas y pide ayuda.", "Leg uit wat je zoekt en vraag hulp."),
      loc("Compare two products in a simple way.", "Compara dos productos de forma sencilla.", "Vergelijk twee producten op een eenvoudige manier."),
      loc("Return an item and explain why.", "Devuelve un artículo y explica por qué.", "Breng een artikel terug en leg uit waarom."),
    ],
    grammar: ["Vergelijkingen", "Hoeveel en telwoorden", "Bijvoeglijke naamwoorden"],
    situations: [
      "At the weekly market",
      "Returning an item to a shop",
      "Comparing two phones in a store",
    ],
  },
  {
    id: "a1-a2-04",
    band: "a1-a2",
    level: "A2",
    number: 4,
    title: loc("Ordering and cooking", "Pedir y cocinar", "Bestellen en koken"),
    summary: loc(
      "Order a meal, follow a recipe and talk about dishes.",
      "Pide una comida, sigue una receta y habla de platos.",
      "Bestel een maaltijd, volg een recept en praat over gerechten.",
    ),
    canDo: [
      loc("Order a meal and ask what is in it.", "Pide una comida y pregunta qué lleva.", "Bestel een maaltijd en vraag wat erin zit."),
      loc("Follow a short recipe.", "Sigue una receta corta.", "Volg een kort recept."),
      loc("Talk about a dish and recommend it.", "Habla de un plato y recomiéndalo.", "Praat over een gerecht en rad het aan."),
    ],
    grammar: ["Om te + infinitief", "Werkwoorden zoals willen en moeten", "Scheidbare werkwoorden"],
    situations: [
      "Ordering lunch in a café",
      "Cooking together with a friend",
      "A dinner where someone is vegetarian",
    ],
  },
  {
    id: "a1-a2-05",
    band: "a1-a2",
    level: "A2",
    number: 5,
    title: loc("On the way", "De camino", "Onderweg"),
    summary: loc(
      "Travel by bus, train and bike, ask for directions and read a timetable.",
      "Viaja en autobús, tren y bicicleta, pide indicaciones y lee un horario.",
      "Reis met bus, trein en fiets, vraag de weg en lees een dienstregeling.",
    ),
    canDo: [
      loc("Ask for directions and understand the answer.", "Pide indicaciones y entiende la respuesta.", "Vraag de weg en begrijp het antwoord."),
      loc("Buy a ticket and ask about a delay.", "Compra un billete y pregunta por un retraso.", "Koop een kaartje en vraag naar een vertraging."),
      loc("Read a simple timetable.", "Lee un horario sencillo.", "Lees een eenvoudige dienstregeling."),
    ],
    grammar: ["Scheidbare werkwoorden", "Preposities van plaats en richting", "De gebiedende wijs"],
    situations: [
      "A delayed train and a missed connection",
      "Renting a bicycle for the weekend",
      "Asking a stranger for directions",
    ],
  },
  {
    id: "a1-a2-06",
    band: "a1-a2",
    level: "A2",
    number: 6,
    title: loc("Health", "Salud", "Gezondheid"),
    summary: loc(
      "Describe symptoms, make a doctor's appointment and understand basic advice.",
      "Describe síntomas, pide cita con el médico y entiende consejos básicos.",
      "Beschrijf klachten, maak een afspraak bij de dokter en begrijp eenvoudig advies.",
    ),
    canDo: [
      loc("Describe a simple symptom to a doctor.", "Describe un síntoma sencillo al médico.", "Beschrijf een eenvoudige klacht aan de dokter."),
      loc("Make an appointment by phone.", "Pide una cita por teléfono.", "Maak telefonisch een afspraak."),
      loc("Understand advice about rest and medicine.", "Entiende consejos sobre descanso y medicinas.", "Begrijp advies over rust en medicijnen."),
    ],
    grammar: ["Imperfectum", "Zou + infinitief", "Bijzinnen met omdat"],
    situations: [
      "A visit to the doctor about a cold",
      "Collecting medicine at the pharmacy",
      "A phone call to reschedule an appointment",
    ],
  },
  {
    id: "a1-a2-07",
    band: "a1-a2",
    level: "A2",
    number: 7,
    title: loc("Work", "Trabajo", "Werk"),
    summary: loc(
      "Talk about jobs, tasks, hours and simple workplace routines.",
      "Habla de empleos, tareas, horarios y rutinas sencillas del trabajo.",
      "Praat over banen, taken, werktijden en eenvoudige routines op het werk.",
    ),
    canDo: [
      loc("Say what your job is and what you do.", "Di cuál es tu trabajo y qué haces.", "Vertel wat je werk is en wat je doet."),
      loc("Ask about working hours and breaks.", "Pregunta por el horario y las pausas.", "Vraag naar werktijden en pauzes."),
      loc("Understand a simple instruction from a colleague.", "Entiende una instrucción sencilla de un compañero.", "Begrijp een eenvoudige instructie van een collega."),
    ],
    grammar: ["Tegenwoordige tijd", "Modale werkwoorden", "Werkwoorden met vaste preposities"],
    situations: [
      "A first day at a new job",
      "A busy shift in a hospital",
      "Asking a manager for a day off",
    ],
  },
  {
    id: "a1-a2-08",
    band: "a1-a2",
    level: "A2",
    number: 8,
    title: loc("Free time", "Tiempo libre", "Vrije tijd"),
    summary: loc(
      "Talk about hobbies, sports and invitations, and make simple plans.",
      "Habla de aficiones, deportes e invitaciones, y haz planes sencillos.",
      "Praat over hobby's, sport en uitnodigingen, en maak eenvoudige plannen.",
    ),
    canDo: [
      loc("Talk about what you do in your free time.", "Habla de lo que haces en tu tiempo libre.", "Vertel wat je in je vrije tijd doet."),
      loc("Invite someone and respond to an invitation.", "Invita a alguien y responde a una invitación.", "Nodig iemand uit en reageer op een uitnodiging."),
      loc("Agree on a day and time to meet.", "Acuerda un día y una hora para quedar.", "Spreek een dag en tijd af."),
    ],
    grammar: ["Toekomst met gaan", "Zou leuk vinden", "Wederkerende voornaamwoorden"],
    situations: [
      "Inviting a colleague to play football",
      "Planning a weekend trip with friends",
      "Joining a local choir",
    ],
  },
  {
    id: "a1-a2-09",
    band: "a1-a2",
    level: "A2",
    number: 9,
    title: loc("Describing people", "Describir personas", "Mensen beschrijven"),
    summary: loc(
      "Describe people, relationships and shared memories.",
      "Describe personas, relaciones y recuerdos compartidos.",
      "Beschrijf mensen, relaties en gedeelde herinneringen.",
    ),
    canDo: [
      loc("Describe someone's appearance and character.", "Describe el aspecto y el carácter de alguien.", "Beschrijf hoe iemand eruitziet en hoe iemand is."),
      loc("Explain how two people are related.", "Explica cómo se relacionan dos personas.", "Leg uit hoe twee mensen familie van elkaar zijn."),
      loc("Talk about a shared memory.", "Habla de un recuerdo compartido.", "Praat over een gedeelde herinnering."),
    ],
    grammar: ["Bijvoeglijke naamwoorden", "Bezittelijke voornaamwoorden", "Persoonlijke voornaamwoorden"],
    situations: [
      "Meeting a partner's family",
      "A birthday party with old friends",
      "Looking at photos from a holiday",
    ],
  },
  {
    id: "a1-a2-10",
    band: "a1-a2",
    level: "A2",
    number: 10,
    title: loc("Society", "Sociedad", "Samenleving"),
    summary: loc(
      "Deal with the municipality, appointments, forms and simple rules.",
      "Trata con el ayuntamiento, citas, formularios y normas sencillas.",
      "Regel zaken met de gemeente, afspraken, formulieren en eenvoudige regels.",
    ),
    canDo: [
      loc("Fill in a simple form.", "Rellena un formulario sencillo.", "Vul een eenvoudig formulier in."),
      loc("Make and change an appointment.", "Pide y cambia una cita.", "Maak en wijzig een afspraak."),
      loc("Understand a short official letter.", "Entiende una carta oficial corta.", "Begrijp een korte officiële brief."),
    ],
    grammar: ["Conjuncties", "Passieve zinnen (basis)", "Formele brieven"],
    situations: [
      "Applying for a parking permit",
      "A letter about a missed appointment",
      "Registering a move to a new address",
    ],
  },

  // ── A2 → B1 ──────────────────────────────────────────────────────────────
  {
    id: "a2-b1-01",
    band: "a2-b1",
    level: "B1",
    number: 1,
    title: loc("Identity and stories", "Identidad y relatos", "Identiteit en verhalen"),
    summary: loc(
      "Tell your life story, describe turning points and explain who you are.",
      "Cuenta tu historia, describe momentos decisivos y explica quién eres.",
      "Vertel je levensverhaal, beschrijf keerpunten en leg uit wie je bent.",
    ),
    canDo: [
      loc("Narrate events in the past in a connected way.", "Narra hechos del pasado de forma conectada.", "Vertel gebeurtenissen in het verleden samenhangend."),
      loc("Explain why you made an important decision.", "Explica por qué tomaste una decisión importante.", "Leg uit waarom je een belangrijke beslissing nam."),
      loc("Describe how your background shapes your identity.", "Describe cómo tu origen forma tu identidad.", "Beschrijf hoe je achtergrond je identiteit vormt."),
    ],
    grammar: ["Werkwoordstijden in verhalen", "Conjuncties en signaalwoorden", "Relatieve bijzinnen"],
    situations: [
      "A job interview about your background",
      "A letter to the immigration office",
      "Telling a friend how you ended up in the Netherlands",
    ],
  },
  {
    id: "a2-b1-02",
    band: "a2-b1",
    level: "B1",
    number: 2,
    title: loc("Housing and neighbourhood", "Vivienda y barrio", "Wonen en buurt"),
    summary: loc(
      "Discuss housing, neighbourhoods, complaints and shared spaces.",
      "Habla de vivienda, barrios, quejas y espacios compartidos.",
      "Praat over wonen, buurten, klachten en gedeelde ruimtes.",
    ),
    canDo: [
      loc("Explain a housing problem and propose a solution.", "Explica un problema de vivienda y propón una solución.", "Leg een woonprobleem uit en stel een oplossing voor."),
      loc("Write a complaint to a landlord or association.", "Escribe una queja al casero o a la comunidad.", "Schrijf een klacht aan de verhuurder of buurtvereniging."),
      loc("Discuss rules for shared spaces.", "Habla de las normas de los espacios compartidos.", "Bespreek regels voor gedeelde ruimtes."),
    ],
    grammar: ["Zou(den)", "Er (1)", "Passieve zinnen"],
    situations: [
      "A dispute about the service costs",
      "A neighbourhood meeting about parking",
      "Reporting noise from a neighbour",
    ],
  },
  {
    id: "a2-b1-03",
    band: "a2-b1",
    level: "B1",
    number: 3,
    title: loc("Health and lifestyle", "Salud y estilo de vida", "Gezondheid en leefstijl"),
    summary: loc(
      "Talk about habits, stress, sleep and long-term health.",
      "Habla de hábitos, estrés, sueño y salud a largo plazo.",
      "Praat over gewoonten, stress, slaap en gezondheid op lange termijn.",
    ),
    canDo: [
      loc("Give and respond to advice about habits.", "Da y responde a consejos sobre hábitos.", "Geef en reageer op advies over gewoonten."),
      loc("Explain how stress affects your daily life.", "Explica cómo el estrés afecta tu vida diaria.", "Leg uit hoe stress je dagelijks leven beïnvloedt."),
      loc("Discuss a health goal and make a plan.", "Habla de un objetivo de salud y haz un plan.", "Bespreek een gezondheidsdoel en maak een plan."),
    ],
    grammar: ["Zou moeten", "Bijzinnen met als en wanneer", "Werkwoorden met vaste preposities"],
    situations: [
      "A consultation about sleep problems",
      "A conversation about work stress",
      "Joining a running group",
    ],
  },
  {
    id: "a2-b1-04",
    band: "a2-b1",
    level: "B1",
    number: 4,
    title: loc("Work and career", "Trabajo y carrera", "Werk en loopbaan"),
    summary: loc(
      "Apply for a job, describe experience and handle meetings.",
      "Solicita empleo, describe tu experiencia y participa en reuniones.",
      "Solliciteer, beschrijf je ervaring en neem deel aan vergaderingen.",
    ),
    canDo: [
      loc("Write a short application and explain your motivation.", "Escribe una solicitud breve y explica tu motivación.", "Schrijf een korte sollicitatie en leg je motivatie uit."),
      loc("Describe your experience in an interview.", "Describe tu experiencia en una entrevista.", "Beschrijf je ervaring in een sollicitatiegesprek."),
      loc("Contribute to a meeting and summarise decisions.", "Participa en una reunión y resume las decisiones.", "Draag bij aan een vergadering en vat besluiten samen."),
    ],
    grammar: ["Relatieve voornaamwoorden (1)", "Formele e-mails", "De indirecte rede"],
    situations: [
      "A job interview for a project role",
      "Asking for feedback after a probation period",
      "A team meeting about a deadline",
    ],
  },
  {
    id: "a2-b1-05",
    band: "a2-b1",
    level: "B1",
    number: 5,
    title: loc("Education and research", "Educación e investigación", "Opleiding en onderzoek"),
    summary: loc(
      "Talk about study, research and presenting what you have learned.",
      "Habla de estudios, investigación y presenta lo que has aprendido.",
      "Praat over studie, onderzoek en presenteer wat je hebt geleerd.",
    ),
    canDo: [
      loc("Explain a study programme and its requirements.", "Explica un programa de estudios y sus requisitos.", "Leg een opleiding en de eisen uit."),
      loc("Describe a small research project.", "Describe un pequeño proyecto de investigación.", "Beschrijf een klein onderzoeksproject."),
      loc("Give a short presentation with slides.", "Da una presentación breve con diapositivas.", "Geef een korte presentatie met dia's."),
    ],
    grammar: ["Om te + infinitief", "(Te) + infinitief", "Passieve zinnen"],
    situations: [
      "Choosing between two study programmes",
      "A presentation about a survey",
      "Asking a lecturer for an extension",
    ],
  },
  {
    id: "a2-b1-06",
    band: "a2-b1",
    level: "B1",
    number: 6,
    title: loc("Travel and mobility", "Viajes y movilidad", "Reizen en mobiliteit"),
    summary: loc(
      "Plan trips, compare options and deal with delays and changes.",
      "Planifica viajes, compara opciones y resuelve retrasos y cambios.",
      "Plan reizen, vergelijk opties en los vertragingen en wijzigingen op.",
    ),
    canDo: [
      loc("Compare travel options and explain your choice.", "Compara opciones de viaje y explica tu elección.", "Vergelijk reisopties en leg je keuze uit."),
      loc("Change a booking and explain the problem.", "Cambia una reserva y explica el problema.", "Wijzig een boeking en leg het probleem uit."),
      loc("Describe a trip and what went wrong.", "Describe un viaje y lo que salió mal.", "Beschrijf een reis en wat er misging."),
    ],
    grammar: ["Zou(den) (2)", "Vergelijkingen", "Voorwaardelijke zinnen"],
    situations: [
      "A hotel booking that does not match",
      "A missed connection at the station",
      "Planning a weekend away by car or train",
    ],
  },
  {
    id: "a2-b1-07",
    band: "a2-b1",
    level: "B1",
    number: 7,
    title: loc("Media and technology", "Medios y tecnología", "Media en technologie"),
    summary: loc(
      "Follow the news, talk about social media and describe digital life.",
      "Sigue las noticias, habla de redes sociales y describe la vida digital.",
      "Volg het nieuws, praat over sociale media en beschrijf digitaal leven.",
    ),
    canDo: [
      loc("Summarise a news item in your own words.", "Resume una noticia con tus propias palabras.", "Vat een nieuwsbericht in je eigen woorden samen."),
      loc("Explain how you use social media.", "Explica cómo usas las redes sociales.", "Leg uit hoe je sociale media gebruikt."),
      loc("Report a digital problem, such as a phishing email.", "Denuncia un problema digital, como un correo de phishing.", "Meld een digitaal probleem, zoals een phishingmail."),
    ],
    grammar: ["Indirecte rede", "Relatieve bijzinnen", "Woorden met -ing en -heid"],
    situations: [
      "Discussing a news article with a colleague",
      "A phone call about a suspicious email",
      "Comparing two news apps",
    ],
  },
  {
    id: "a2-b1-08",
    band: "a2-b1",
    level: "B1",
    number: 8,
    title: loc("Sustainability", "Sostenibilidad", "Duurzaamheid"),
    summary: loc(
      "Discuss energy, waste, transport and sustainable choices.",
      "Habla de energía, residuos, transporte y elecciones sostenibles.",
      "Praat over energie, afval, vervoer en duurzame keuzes.",
    ),
    canDo: [
      loc("Explain how you separate waste at home.", "Explica cómo separas los residuos en casa.", "Leg uit hoe je thuis afval scheidt."),
      loc("Compare sustainable and less sustainable options.", "Compara opciones sostenibles y menos sostenibles.", "Vergelijk duurzame en minder duurzame opties."),
      loc("Give a short opinion about a local energy plan.", "Da una opinión breve sobre un plan energético local.", "Geef een korte mening over een lokaal energieplan."),
    ],
    grammar: ["Er (2)", "Relatief waar", "Passieve zinnen"],
    situations: [
      "A neighbourhood plan for solar panels",
      "Choosing between an electric and a petrol car",
      "A community garden meeting",
    ],
  },
  {
    id: "a2-b1-09",
    band: "a2-b1",
    level: "B1",
    number: 9,
    title: loc("Relationships and conflict", "Relaciones y conflictos", "Relaties en conflicten"),
    summary: loc(
      "Explain disagreements, negotiate and repair relationships.",
      "Explica desacuerdos, negocia y repara relaciones.",
      "Leg meningsverschillen uit, onderhandel en herstel relaties.",
    ),
    canDo: [
      loc("Describe a disagreement without taking sides.", "Describe un desacuerdo sin tomar partido.", "Beschrijf een meningsverschil zonder partij te kiezen."),
      loc("Apologise and propose a solution.", "Discúlpate y propón una solución.", "Bied je excuses aan en stel een oplossing voor."),
      loc("Set a boundary in a respectful way.", "Pon un límite de forma respetuosa.", "Stel op een respectvolle manier een grens."),
    ],
    grammar: ["Zou(den) (3)", "Bijzinnen met hoewel", "Modale partikels"],
    situations: [
      "Two friends who stopped speaking",
      "A conflict between siblings about care",
      "Dividing household tasks with a partner",
    ],
  },
  {
    id: "a2-b1-10",
    band: "a2-b1",
    level: "B1",
    number: 10,
    title: loc("Money and administration", "Dinero y administración", "Geld en administratie"),
    summary: loc(
      "Handle bills, contracts, banking and official letters.",
      "Gestiona facturas, contratos, banca y cartas oficiales.",
      "Regel rekeningen, contracten, bankzaken en officiële brieven.",
    ),
    canDo: [
      loc("Question a bill and ask for an explanation.", "Cuestiona una factura y pide una explicación.", "Betwist een rekening en vraag om uitleg."),
      loc("Understand the main points of a contract.", "Entiende los puntos principales de un contrato.", "Begrijp de belangrijkste punten van een contract."),
      loc("Write a short formal email about a payment.", "Escribe un correo formal breve sobre un pago.", "Schrijf een korte formele e-mail over een betaling."),
    ],
    grammar: ["Passieve zinnen", "Formele briefconventies", "Getallen en bedragen"],
    situations: [
      "An unexpected energy bill",
      "A deposit that was not returned",
      "A bank card that stopped working",
    ],
  },

  // ── B1 → B2 ──────────────────────────────────────────────────────────────
  {
    id: "b1-b2-01",
    band: "b1-b2",
    level: "B2",
    number: 1,
    title: loc("News and opinion", "Actualidad y opinión", "Nieuws en mening"),
    summary: loc(
      "Summarise news, distinguish fact from opinion and take a position.",
      "Resume noticias, distingue hechos de opiniones y toma posición.",
      "Vat nieuws samen, onderscheid feit en mening en neem een standpunt in.",
    ),
    canDo: [
      loc("Summarise a news article and identify its angle.", "Resume una noticia e identifica su enfoque.", "Vat een nieuwsartikel samen en herken de invalshoek."),
      loc("Separate factual claims from opinions.", "Separa los hechos de las opiniones.", "Onderscheid feiten van meningen."),
      loc("Defend a position and respond to counterarguments.", "Defiende una posición y responde a contraargumentos.", "Verdedig een standpunt en reageer op tegenargumenten."),
    ],
    grammar: ["Passieve zinnen", "Relatieve voornaamwoorden (2)", "Nuance met modale partikels"],
    situations: [
      "A radio debate about housing policy",
      "An opinion piece about public transport",
      "A discussion about a controversial headline",
    ],
  },
  {
    id: "b1-b2-02",
    band: "b1-b2",
    level: "B2",
    number: 2,
    title: loc("Culture and art", "Cultura y arte", "Cultuur en kunst"),
    summary: loc(
      "Discuss art, literature and film, and interpret cultural products.",
      "Habla de arte, literatura y cine, e interpreta productos culturales.",
      "Praat over kunst, literatuur en film, en interpreteer culturele producten.",
    ),
    canDo: [
      loc("Describe a work of art and explain its effect.", "Describe una obra de arte y explica su efecto.", "Beschrijf een kunstwerk en leg het effect uit."),
      loc("Give a reasoned opinion about a film or book.", "Da una opinión razonada sobre una película o un libro.", "Geef een beargumenteerde mening over een film of boek."),
      loc("Compare two cultural works.", "Compara dos obras culturales.", "Vergelijk twee culturele werken."),
    ],
    grammar: ["Bijvoeglijke naamwoorden", "Vergelijkingen", "Stijl en register"],
    situations: [
      "A museum visit and a favourite painting",
      "A film discussion after the cinema",
      "A local exhibition that divides the neighbourhood",
    ],
  },
  {
    id: "b1-b2-03",
    band: "b1-b2",
    level: "B2",
    number: 3,
    title: loc("Science and society", "Ciencia y sociedad", "Wetenschap en samenleving"),
    summary: loc(
      "Read research summaries and discuss evidence, ethics and impact.",
      "Lee resúmenes de investigación y debate pruebas, ética e impacto.",
      "Lees onderzoekssamenvattingen en bespreek bewijs, ethiek en impact.",
    ),
    canDo: [
      loc("Explain a study and its limitations.", "Explica un estudio y sus limitaciones.", "Leg een onderzoek en de beperkingen uit."),
      loc("Discuss the ethical side of a technology.", "Debate el lado ético de una tecnología.", "Bespreek de ethische kant van een technologie."),
      loc("Connect research to a policy decision.", "Relaciona la investigación con una decisión política.", "Koppel onderzoek aan een beleidsbeslissing."),
    ],
    grammar: ["Relatieve bijzinnen", "Passieve zinnen", "Nominalisaties"],
    situations: [
      "A public lecture on climate research",
      "A debate about AI in healthcare",
      "A news item about a medical study",
    ],
  },
  {
    id: "b1-b2-04",
    band: "b1-b2",
    level: "B2",
    number: 4,
    title: loc("Work and professional development", "Trabajo y desarrollo profesional", "Werk en professionalisering"),
    summary: loc(
      "Negotiate, lead meetings and give structured feedback.",
      "Negocia, dirige reuniones y da comentarios estructurados.",
      "Onderhandel, leid vergaderingen en geef gestructureerde feedback.",
    ),
    canDo: [
      loc("Negotiate conditions and justify a proposal.", "Negocia condiciones y justifica una propuesta.", "Onderhandel over voorwaarden en onderbouw een voorstel."),
      loc("Lead a meeting and keep it on track.", "Dirige una reunión y mantenla centrada.", "Leid een vergadering en houd die op koers."),
      loc("Give specific, constructive feedback.", "Da comentarios específicos y constructivos.", "Geef concrete, constructieve feedback."),
    ],
    grammar: ["Zou(den) (formeel)", "Indirecte rede", "Beleefdheid en register"],
    situations: [
      "A salary negotiation",
      "A performance review",
      "A project meeting that is running late",
    ],
  },
  {
    id: "b1-b2-05",
    band: "b1-b2",
    level: "B2",
    number: 5,
    title: loc("Politics and citizenship", "Política y ciudadanía", "Politiek en burgerschap"),
    summary: loc(
      "Follow policy debates, understand institutions and discuss participation.",
      "Sigue debates políticos, entiende las instituciones y debate la participación.",
      "Volg beleidsdebatten, begrijp instellingen en bespreek participatie.",
    ),
    canDo: [
      loc("Explain how a local decision is made.", "Explica cómo se toma una decisión local.", "Leg uit hoe een lokale beslissing tot stand komt."),
      loc("Summarise a political debate fairly.", "Resume un debate político con imparcialidad.", "Vat een politiek debat eerlijk samen."),
      loc("Argue for or against a policy measure.", "Argumenta a favor o en contra de una medida política.", "Bepleit of bekritiseer een beleidsmaatregel."),
    ],
    grammar: ["Passieve constructies", "Conjuncties van toegeving", "Abstracte zelfstandige naamwoorden"],
    situations: [
      "A city council debate about parking",
      "A referendum campaign",
      "A conversation about voting rights",
    ],
  },
  {
    id: "b1-b2-06",
    band: "b1-b2",
    level: "B2",
    number: 6,
    title: loc("Health and care", "Salud y sistema sanitario", "Gezondheid en zorg"),
    summary: loc(
      "Discuss healthcare, prevention and ethical questions in care.",
      "Habla del sistema sanitario, la prevención y la ética asistencial.",
      "Praat over gezondheidszorg, preventie en ethische vragen in de zorg.",
    ),
    canDo: [
      loc("Explain how the healthcare system is organised.", "Explica cómo se organiza el sistema sanitario.", "Leg uit hoe de gezondheidszorg is georganiseerd."),
      loc("Discuss prevention and personal responsibility.", "Debate la prevención y la responsabilidad personal.", "Bespreek preventie en eigen verantwoordelijkheid."),
      loc("Give a nuanced opinion about care priorities.", "Da una opinión matizada sobre prioridades sanitarias.", "Geef een genuanceerde mening over zorgprioriteiten."),
    ],
    grammar: ["Er (3)", "Passieve zinnen", "Voorwaardelijke constructies"],
    situations: [
      "A debate about waiting lists",
      "A conversation about preventive screening",
      "An article about cuts in care",
    ],
  },
  {
    id: "b1-b2-07",
    band: "b1-b2",
    level: "B2",
    number: 7,
    title: loc("Environment and climate", "Medio ambiente y clima", "Milieu en klimaat"),
    summary: loc(
      "Discuss climate policy, energy transition and collective responsibility.",
      "Habla de política climática, transición energética y responsabilidad colectiva.",
      "Praat over klimaatbeleid, energietransitie en collectieve verantwoordelijkheid.",
    ),
    canDo: [
      loc("Explain a climate policy and its trade-offs.", "Explica una política climática y sus compensaciones.", "Leg een klimaatbeleid en de afwegingen uit."),
      loc("Discuss individual versus collective responsibility.", "Debate la responsabilidad individual frente a la colectiva.", "Bespreek individuele versus collectieve verantwoordelijkheid."),
      loc("Evaluate a sustainability claim critically.", "Evalúa críticamente una afirmación sobre sostenibilidad.", "Beoordeel een duurzaamheidsclaim kritisch."),
    ],
    grammar: ["Nominalisaties", "Relatieve bijzinnen", "Argumentatiestructuur"],
    situations: [
      "A debate about a carbon tax",
      "A company's sustainability report",
      "A local protest against a wind farm",
    ],
  },
  {
    id: "b1-b2-08",
    band: "b1-b2",
    level: "B2",
    number: 8,
    title: loc("Law and safety", "Derecho y seguridad", "Recht en veiligheid"),
    summary: loc(
      "Understand rules, rights, crime reports and legal procedures.",
      "Entiende normas, derechos, denuncias y procedimientos legales.",
      "Begrijp regels, rechten, aangiftes en juridische procedures.",
    ),
    canDo: [
      loc("Explain your rights in a simple situation.", "Explica tus derechos en una situación sencilla.", "Leg je rechten uit in een eenvoudige situatie."),
      loc("Report an incident clearly and in order.", "Denuncia un incidente con claridad y orden.", "Doe een melding op een duidelijke en geordende manier."),
      loc("Understand the main points of a legal letter.", "Entiende los puntos principales de una carta legal.", "Begrijp de hoofdpunten van een juridische brief."),
    ],
    grammar: ["Passieve zinnen", "Formele taal", "Voorzetsels in vaste combinaties"],
    situations: [
      "Reporting a stolen bicycle",
      "A letter about a fine",
      "A conversation with a legal adviser",
    ],
  },
  {
    id: "b1-b2-09",
    band: "b1-b2",
    level: "B2",
    number: 9,
    title: loc("Economy and finance", "Economía y finanzas", "Economie en financiën"),
    summary: loc(
      "Discuss markets, personal finance and economic trade-offs.",
      "Habla de mercados, finanzas personales y disyuntivas económicas.",
      "Praat over markten, persoonlijke financiën en economische afwegingen.",
    ),
    canDo: [
      loc("Describe a trend using numbers and comparisons.", "Describe una tendencia con números y comparaciones.", "Beschrijf een trend met cijfers en vergelijkingen."),
      loc("Explain a personal financial decision.", "Explica una decisión financiera personal.", "Leg een persoonlijke financiële beslissing uit."),
      loc("Discuss the costs and benefits of a measure.", "Debate los costes y beneficios de una medida.", "Bespreek de kosten en baten van een maatregel."),
    ],
    grammar: ["Getallen en trends", "Vergelijkingen", "Passieve zinnen"],
    situations: [
      "A news item about inflation",
      "A conversation about saving for a house",
      "A debate about a new tax",
    ],
  },
  {
    id: "b1-b2-10",
    band: "b1-b2",
    level: "B2",
    number: 10,
    title: loc("Language and identity", "Lengua e identidad", "Taal en identiteit"),
    summary: loc(
      "Reflect on language, migration, culture and belonging.",
      "Reflexiona sobre lengua, migración, cultura y pertenencia.",
      "Reflecteer op taal, migratie, cultuur en erbij horen.",
    ),
    canDo: [
      loc("Reflect on how language shapes belonging.", "Reflexiona sobre cómo la lengua forma la pertenencia.", "Reflecteer op hoe taal gevoel van erbij horen vormt."),
      loc("Discuss advantages and disadvantages of multilingualism.", "Debate ventajas y desventajas del multilingüismo.", "Bespreek voor- en nadelen van meertaligheid."),
      loc("Explain a cultural misunderstanding.", "Explica un malentendido cultural.", "Leg een cultureel misverstand uit."),
    ],
    grammar: ["Register en stijl", "Indirecte rede", "Metaforische uitdrukkingen"],
    situations: [
      "A conversation about accents and identity",
      "A debate about language policy at school",
      "A personal story about learning Dutch",
    ],
  },
];

export const DEFAULT_UNIT: UnitId = "a0-a1-01";

const unitIndex = new Map(units.map((unit) => [unit.id, unit]));

export function unitById(id: string | null | undefined): Unit | undefined {
  return id ? unitIndex.get(id as UnitId) : undefined;
}

export function isUnitId(value: string | null | undefined): value is UnitId {
  return unitById(value) !== undefined;
}

export function unitsByBand(band: BandId): Unit[] {
  return units.filter((unit) => unit.band === band);
}

export function unitTitle(id: UnitId, locale: keyof Localized<string>): string {
  const unit = unitById(id);
  return unit ? unit.title[locale] : id;
}
