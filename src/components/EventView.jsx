import { useState, useEffect, useRef } from "react";
import { SPR_BIG, VECCHIO_DIALOGHI } from "../data/art.js";
import { MACELLAIO_IMPLANTS, CHIRURGO_OSCURO_IMPLANTS, GRATTATORE_DEFS } from "../data/items.js";
import { pickNewRelic } from "../utils/hasRelic.js";
import { surgeonPrice } from "../utils/shop.js";
import { AudioEngine } from "../audio.js";
import { EventStage } from "./event/EventStage.jsx";

// ─── PERSONAGGI ED EVENTI ───────────────────────────────────────
// Ogni scelta ha quattro parti:
//   label = cosa fai · hint = cosa succede (numeri veri, presi dai gestori in
//   hooks/useEventHandlers.js) · cost = cosa paghi · tag = probabilità o rischio.
// Se cambi un numero nel gestore, cambia anche il hint.

const NPC_CAT = {
  ladro:      { label: "Nemico",      icon: "⚔️", danger: 3 },
  miniboss:   { label: "Sfida",       icon: "💀", danger: 3 },
  poliziotto: { label: "Legge",       icon: "🚔", danger: 2 },
  spacciatore:{ label: "Sottobanco",  icon: "🤫", danger: 1 },
  bambino:    { label: "Collezionista", icon: "🃏", danger: 0 },
  mendicante: { label: "Bancarella",  icon: "🧿", danger: 0 },
  chirurgo:   { label: "Chirurgo",    icon: "💉", danger: 1 },
  macellaio:  { label: "Chirurgo",    icon: "🔪", danger: 2 },
  anziana:    { label: "Guaritrice",  icon: "✨", danger: 1 },
  sacerdote:  { label: "Sacerdote",   icon: "⛪", danger: 0 },
  stregone:   { label: "Stregone",    icon: "🧙", danger: 0 },
  maestroTe:  { label: "Sala da tè",  icon: "🍵", danger: 0 },
  streamer:   { label: "In diretta",  icon: "📱", danger: 1 },
  guantaio:   { label: "Artigiano",   icon: "🧤", danger: 0 },
  evento:     { label: "Evento",      icon: "✦",  danger: 0 },
  zaino:      { label: "Oggetto",     icon: "🎒", danger: 0 },
};

// Tono base della "voce" a blip, per personaggio (gli altri 220 Hz)
const TALK_PITCH = { mendicante: 140, spacciatore: 180, bambino: 320, anziana: 160, boss: 100 };

const euro = (n) => `€${n}`;

export function EventView({ node, player, onChoice }) {
  const eventoVariant = useRef((() => {
    const r = Math.random();
    if (r < 0.34) return "lettore";
    if (r < 0.67) return "moneta";
    return "voce";
  })());

  const alive = player.nails.filter(n => n.state !== "morta").length;
  // Costa n euro: prezzo sul talloncino, spenta se non bastano
  const pay = (n) => ({ cost: euro(n), condition: player.money >= n, disabledNote: `Ti mancano €${Math.max(0, Math.ceil(n - player.money))}` });
  // Costa un'unghia: serve averne almeno un'altra viva
  const payNail = { cost: "1 unghia", risk: true, condition: alive > 1, disabledNote: "È l'ultima unghia viva: tienila" };
  const leave = (label = "No, grazie") => ({ label, action: "leave", tag: "Esci" });
  const hatWorks = { label: "Tieni il cappello e passa", hint: "Il Cappello Sbirro si consuma.", action: "cappelloVsLadro", tag: "Sicuro" };

  const events = {
    ladro: {
      title: "Ladro di dita",
      text: player.cappelloSbirroWorn ? "Uno sbirro! Scusa capo, non ti avevo riconosciuto!" : "Fermo lì, bello. O mi dai qualcosa, o mi prendo le dita.",
      choices: player.cappelloSbirroWorn ? [hatWorks] : [
        ...(player.equippedGrattatore?.silent ? [{ label: "Passa in silenzio", hint: "Col Plettro in mano non ti sente.", action: "silentBypass", tag: "Sicuro" }] : []),
        { label: "Combatti", hint: "Se vinci tieni il bottino.", action: "fight", tag: "Scontro", risk: true },
        { label: "Dagli un oggetto", hint: "Ne perdi uno a caso dallo zaino e passi.", action: "giveItem", cost: "1 oggetto", condition: player.items.length > 0, disabledNote: "Hai lo zaino vuoto" },
        { label: "Scappa", hint: player.items.length ? "Se ti prende, perdi un oggetto a caso." : "Se ti prende, non hai niente da farti rubare.", action: "flee", tag: "riesci 50%", risk: true },
      ],
    },
    spacciatore: (() => {
      if (player.snitchedOn) return {
        title: "Lo spacciatore sa tutto",
        text: "Tu! Sei quello che ha cantato con le guardie! Adesso canto io.",
        choices: [
          { label: "Combatti", hint: "Se vinci tieni il bottino.", action: "fight", tag: "Scontro", risk: true },
          { label: "Scappa", hint: "Se ti prende, perdi un oggetto a caso.", action: "flee", tag: "riesci 50%", risk: true },
        ],
      };
      // Già nervoso quando lo incontri (deciso in mappa).
      if (node.angry) return {
        title: "Lo spacciatore è nervoso",
        text: "Chi ti manda? Chi?! Non fare un altro passo.",
        choices: [
          { label: "Calmalo con dei soldi", hint: "Se li prende e te ne vai tranquillo.", action: "bribeSpacciatore", ...pay(15) },
          { label: "Combatti", hint: "Se vinci tieni il bottino.", action: "fight", tag: "Scontro", risk: true },
          { label: "Scappa", hint: "Se ti prende, si combatte.", action: "fleeAngry", tag: "riesci 60%", risk: true },
        ],
      };
      if (player.cappelloSbirroWorn) return { title: "Lo spacciatore", text: "Psst, ho roba buo... UNO SBIRRO! Io non ti conosco!", choices: [hatWorks] };
      return {
        title: "Lo spacciatore",
        text: player.bluffsBought > 1 ? "Rieccoti! Stavolta è roba vera, parola. Sì, lo dico sempre."
          : player.bluffsBought > 0 ? "Rieccoti, fratello. L'altra volta è stata sfiga. Stavolta è roba vera."
          : "Psst. Ho sigarette speciali e biglietti che vincono da soli. Fidati.",
        choices: [
          { label: "Sigaretta con erba", hint: "+2 Fortuna per 4 tappe e cura l'unghia in uso.", action: "buyHerb", ...pay(8) },
          { label: "Biglietto di contrabbando", hint: "Lui dice che paga. La sua faccia dice altro.", action: "buyContra", ...pay(25) },
          { label: "Biglietto «vincente garantito»", hint: "Se è vero, vince. Se è taroccato, niente premio e un'unghia rovinata.", action: "buyFalsoVincente", ...pay(15), risk: true },
          leave(),
        ],
      };
    })(),
    chirurgo: {
      title: "Il chirurgo oscuro",
      text: "Che schifo di unghie. Tolgo la peggiore e te ne metto una finta. Fa male solo a me.",
      choices: [
        ...CHIRURGO_OSCURO_IMPLANTS.map(impl => ({ label: impl.name, hint: impl.desc, action: `implant_${impl.id}`, ...pay(surgeonPrice(player, impl.cost)) })),
        leave("Tengo le mie"),
      ],
    },
    mendicante: {
      title: "Il mendicante mistico",
      text: player.money < 5 ? "Niente soldi? Le unghie valgono uguale, figliolo." : "Tre mercatini e un sogno profetico per trovare questi grattatori. Scegli.",
      choices: [
        ...["bottone", "bullone", "discoRotto"].map(id => ({ label: GRATTATORE_DEFS[id].name, hint: GRATTATORE_DEFS[id].desc, action: `buyGrat_${id}`, ...pay(GRATTATORE_DEFS[id].cost) })),
        ...(!player.hasVIP ? [{ label: "Fagli l'elemosina", hint: "Ti dà la Tessera VIP: dal tabaccaio trovi tre biglietti speciali e oggetti rari.", action: "elemosinaVIP", ...pay(5) }] : []),
        { label: "Paga il Bottone con un'unghia", hint: "La prima unghia viva muore.", action: "barattoGrat_bottone", ...payNail },
        leave(),
      ],
    },
    zaino: {
      title: "Uno zaino abbandonato",
      text: "Nessuno in giro. Dentro, qualcosa si muove.",
      choices: [
        { label: "Aprilo", hint: "Un oggetto, un grattatore o una pedina. A volte dentro c'è un ladro.", action: "openBag", tag: "85% buono" },
        leave("Lascialo lì"),
      ],
    },
    evento: (() => {
      const visits = player.vecchioVisits || 0;
      if (visits < 3 && node._isVecchio) return VECCHIO_DIALOGHI[visits];
      const risky = { hint: "Soldi, cure, Fortuna o un biglietto. A volte ci rimette un'unghia.", action: "acceptEvent", tag: "A caso", risk: true };
      const sure = { hint: "+2 Fortuna per 4 tappe, sicuro.", action: "acceptEventPaid", ...pay(10) };
      const blood = { hint: "+2 Fortuna per 5 tappe, ma un'unghia scende di 1 stato.", action: "acceptEventNail", ...payNail, cost: "−1 stato" };
      return {
        lettore: { title: "Il lettore di unghie", text: "Le unghie non mentono, ragazzo. Nelle tue vedo cose grandi. O terribili.", choices: [
          { label: "Fatti leggere la mano", ...risky }, { label: "Paga per una lettura buona", ...sure }, { label: "Lasciagli un pezzo d'unghia", ...blood }, leave("Tira dritto")] },
        moneta: { title: "Una moneta per terra", text: "Una moneta sul marciapiede. Ti sta guardando.", choices: [
          { label: "Raccoglila", ...risky }, { label: "Falla benedire", ...sure }, { label: "Graffiala con l'unghia", ...blood }, leave("Lasciala lì")] },
        voce: { title: "Una voce nel vicolo", text: "Mi senti? Non girarti. Ascolta e basta.", choices: [
          { label: "Ascoltala", ...risky }, { label: "Lascia dei soldi a terra", ...sure }, { label: "Falle assaggiare un'unghia", ...blood }, leave("Scappa via")] },
      }[eventoVariant.current];
    })(),
    miniboss: {
      title: "Il campione del tabacchino",
      text: "Dove vai? Qui prima si gratta contro di me. Se vinci ti ridò un dito. Se perdi, me li tengo tutti.",
      choices: [
        { label: "Accetta la sfida", hint: "Se vinci tieni il bottino e un'unghia morta torna Sana.", action: "fight", tag: "Scontro", risk: true },
        leave("Vai via, non costa niente"),
      ],
    },
    poliziotto: (() => {
      const hat = { label: "Mostra il Cappello Sbirro", hint: "Ti scambia per un collega. Il cappello si consuma.", action: "useCappello", tag: "Sicuro" };
      const run = { label: "Scappa", hint: "Se ti prende finisci in cella.", action: "fintotonto", tag: "riesci 20%", risk: true };
      if (node.angry) return {
        title: "Un poliziotto di cattivo umore",
        text: "Fermo! Ho avuto una segnalazione. E ho dormito male.",
        choices: [
          ...(player.cappelloSbirroWorn ? [hat] : []),
          { label: "Offrigli un caffè molto caro", hint: "Si calma e ti lascia andare.", action: "bribePoliziotto", ...pay(25) },
          { label: "Combatti", hint: "Se vinci tieni il bottino.", action: "fight", tag: "Scontro", risk: true },
          run,
        ],
      };
      const fine = player.giornalettoRead ? 40 : 20;
      return {
        title: "Il poliziotto della lotteria",
        text: player.giornalettoRead ? "Documenti. E quel giornaletto? In luogo pubblico! Multa doppia!"
          : player.snitchedOn ? "Il mio informatore preferito. Documenti lo stesso."
          : "Alt! Tutti questi biglietti... lei non mi sembra un pensionato.",
        choices: [
          ...(player.cappelloSbirroWorn ? [hat] : []),
          { label: fine === 40 ? "Paga la multa doppia" : "Paga la multa", hint: fine === 40 ? "Si tiene anche il giornaletto." : "Paghi e vai.", action: "pagaMulta", ...pay(fine) },
          ...(player.money < 20 ? [
            { label: "Paga con un'unghia", hint: "La prima unghia viva muore.", action: "multaNail", ...payNail },
            ...(!player.cappelloSbirroWorn ? [{ label: "«Non ho un euro»", hint: "Due manganellate: le unghie perdono 2 stati in tutto.", action: "manganellata", cost: "−2 stati", risk: true }] : []),
          ] : []),
          ...(!player.snitchedOn ? [{ label: "Fai la spia sullo spacciatore", hint: "Prendi €30 e niente multa. Da oggi, se lo incontri, ti attacca.", action: "snitchSpacciatore", tag: "+€30", risk: true }] : []),
          { label: "Rifiuta di pagare", hint: "O lascia perdere, o si combatte.", action: "defyPoliziotto", tag: "riesci 45%", risk: true },
          run,
        ],
      };
    })(),
    anziana: (() => {
      const visits = player.anzianaVisits || 0;
      const allMax = player.nails.every(n => n.state === "sana" || n.state === "kawaii" || n.state === "piede");
      const title = "L'anziana maledetta";
      if (visits >= 3) return { title, text: "Tre volte ti ho toccato le mani. Basta così. Vai a lavorare!", choices: [leave("Scusi, nonna")] };
      if (allMax) return { title, text: "Che belle mani. Troppo belle. Non è giusto!", choices: [
        { label: "«Nonna, no!»", hint: "Per gelosia ti strappa 2 unghie. Non hai scelta.", action: "anzianaStrappaGelosia", cost: "2 unghie", risk: true }] };
      if (alive <= 1) return { title, text: "Madonna santa, che mani. Vieni qui, figliolo. Questa era di mio marito.", choices: [
        { label: "«Grazie, nonna»", hint: "Un'unghia morta torna Graffiata.", action: "anzianaRegala", tag: "Gratis" }] };
      const sacra = !player.anzianaSacraGiven && player.nails.some(n => n.state !== "morta");
      return {
        title,
        text: visits ? "Di nuovo tu. Dammi le mani, vediamo se oggi ho il tocco buono." : "Avvicina le mani, figliolo. A volte guarisco. A volte no.",
        choices: [
          { label: "Dalle le mani", hint: "O tutte le unghie salgono di 1 stato, o quella in uso diventa Marcia.", action: "anzianaTocca", tag: "50 e 50", risk: true },
          { label: "Chiedi l'Unghia Sacra", hint: "Il prossimo biglietto vince di sicuro e paga il triplo.", action: "anzianaSacra", ...pay(40),
            ...(sacra ? {} : { condition: false, disabledNote: "Una sola volta per partita" }) },
          leave("No, grazie, nonna"),
        ],
      };
    })(),
    sacerdote: {
      title: "Il sacerdote della Fortuna",
      text: "Dona, figliolo. La Provvidenza rende più di un biglietto. Di solito.",
      choices: [
        { label: "Una moneta", hint: "+1 Fortuna per 3 tappe. L'unghia in uso ignora 3 danni.", action: "dona5", ...pay(5) },
        { label: "Un'offerta vera", hint: "+2 Fortuna per 5 tappe. 2 unghie ignorano 3 danni.", action: "dona15", ...pay(15) },
        { label: "Un'offerta che si vede", hint: "+3 Fortuna per 8 tappe. Tutte le unghie ignorano 3 danni.", action: "dona30", ...pay(30) },
        leave("Non sono credente"),
      ],
    },
    bambino: (() => {
      const TIER_PRICE = { 1:3, 2:10, 3:25, 4:65 };
      const used = player.grattedCards || [];
      const worth = c => (TIER_PRICE[c.tier] || 3) * (c.isWinner ? 2 : 1);
      const n = player.scratchCards.length;
      return {
        title: "Il bambino collezionista",
        text: used.length ? "Hai i biglietti già grattati? Per me valgono oro! Dammeli tutti!"
          : n ? "Ho biglietti fuori produzione da anni. Scambiamo? Dai dai dai!"
          : "Niente biglietti? Che noia. Però se vuoi te ne vendo uno raro.",
        choices: [
          ...(used.length ? [
            { label: used.length === 1 ? "Vendigli il biglietto usato" : `Vendigli i ${used.length} biglietti usati`, hint: "Ogni biglietto ha 1 possibilità su 10 di valere il triplo.", action: "bambinoVendiTutte", tag: `+€${used.reduce((t, c) => t + worth(c), 0)}` },
            ...(used.length > 1 ? [{ label: `Vendi solo «${used[0].name}»`, hint: "Gli altri li tieni.", action: "bambinoVendiUna", tag: `+€${worth(used[0])}` }] : []),
          ] : []),
          ...(n ? [
            { label: "Scambia un biglietto", hint: "Ne prende uno a caso e te ne dà uno raro.", action: "bambinoSwap1", cost: "1 biglietto" },
            { label: "Scambia due biglietti", hint: "Ti dà un Maledetto in edizione limitata: se vince, paga metà in più.", action: "bambinoSwap2", cost: "2 biglietti", condition: n >= 2, disabledNote: "Ne hai solo uno" },
          ] : []),
          { label: "Compra un biglietto raro", hint: "Bocca di Drago, Miliardario, Tredici o Ruota.", action: "bambinoBuy", ...pay(30) },
          leave("Ciao, piccolo"),
        ],
      };
    })(),
    streamer: (() => {
      const cards = player.scratchCards || [];
      return {
        title: "Lo streamer",
        text: cards.length ? "Raga, questo gratta in diretta! Scegli un biglietto, la chat sta impazzendo!" : "Volevo fare un video e non hai nemmeno un biglietto? Contenuto zero.",
        choices: [
          ...cards.map((c, i) => ({ label: `Gratta «${c.name}»`, hint: "Se vinci, premio +50% e una Clip Virale. Se perdi, −€10.", action: `streamerLive_${i}`, tag: "In diretta", risk: true })),
          { label: "Niente telecamere", action: "streamerSkip", tag: "Esci" },
        ],
      };
    })(),
    macellaio: (() => {
      const active = player.nails[player.activeNail];
      const hasImplant = active?.implant && MACELLAIO_IMPLANTS.some(x => x.id === active.implant);
      const title = "Il chirurgo macellaio";
      if (alive === 0) return { title, text: "Qui non c'è niente da operare. Arrivederci.", choices: [leave("Capito")] };
      if (hasImplant) return { title, text: "Quest'unghia l'ho già fatta io. Torna quando si consuma.", choices: [leave("A presto, forse")] };
      return {
        title,
        text: "Lavoro sull'unghia che stai usando. Una volta su quattro sbaglio. Le altre tre, un capolavoro.",
        choices: [
          ...MACELLAIO_IMPLANTS.map(impl => ({ label: impl.name, hint: `${impl.desc} Se sbaglia, l'unghia muore subito.`, action: `macellaio_${impl.id}`, ...pay(surgeonPrice(player, impl.cost)), risk: true })),
          leave("Troppo rischioso"),
        ],
      };
    })(),
    stregone: (() => {
      const title = "Lo stregone della doppia mano";
      if (!player.skills?.includes("ambidestri")) return { title, text: "Tu gratti con una mano sola. Io posso svegliare l'altra.", choices: [
        { label: "Impara la Doppia Mano", hint: "5 unghie in più, tutte Graffiate.", action: "learnAmbidestri", ...pay(200) }, leave("Troppo caro")] };
      if (player.nails.some(n => n.state === "piede")) return { title, text: "Hai anche il Piede. Non ho altro da insegnarti. Non lavarlo mai.", choices: [leave("Grazie, maestro")] };
      return { title, text: "Le mani le hai sveglie. Resta il segreto dei piedi. Tieniti il naso.", choices: [
        { label: "Prendi l'Unghia del Piede", hint: "Un'unghia in più che paga ×3. Al primo danno diventa Graffiata.", action: "unghiaPiede", ...pay(100) }, leave("Passo")] };
    })(),
    maestroTe: {
      title: "Il maestro del tè",
      text: "Siediti. Una tazza cura le dita, due curano la testa.",
      choices: [
        { label: "Tè verde", hint: "Cura l'unghia peggiore. +1 Fortuna per 3 tappe.", action: "teVerde", ...pay(5) },
        { label: "Tè del drago", hint: "Cura 2 unghie. +2 Fortuna per 5 tappe.", action: "teDrago", ...pay(15) },
        { label: "Tè imperiale", hint: "Cura tutte le unghie vive. Quella in uso ignora 3 danni.", action: "teOro", ...pay(40) },
        { label: "Chiedi del Drago d'Oro", hint: "Un consiglio per battere il boss di questo quartiere.", action: "dragoLore", tag: "Gratis" },
        leave("Non ho sete"),
      ],
    },
    guantaio: (() => {
      const has = (player.grattatori || []).some(g => g.id === "guantoBoss");
      return {
        title: "Il guantaio",
        text: has ? "Il mio pezzo migliore ce l'hai già. Tienilo per il boss." : "Un guanto solo, per una sera sola. La sera del boss.",
        choices: has ? [leave("Lo tengo da parte")] : [
          { label: "Compra il Guanto da BOSS", hint: GRATTATORE_DEFS.guantoBoss.desc, action: "buyGuantoBoss", ...pay(60) },
          { label: "Pagalo in parte con un'unghia", hint: "Paghi €20 e la prima unghia viva muore.", action: "barattoGuantoBoss", cost: "€20 + unghia", risk: true,
            condition: player.money >= 20 && alive > 1, disabledNote: "Servono €20 e almeno 2 unghie vive" },
          leave("Troppo caro"),
        ],
      };
    })(),
  };

  // Tappa segreta (aperta con la Fortuna): tre premi, se ne prende uno
  const segreto = {
    title: "Il retrobottega",
    text: "Pochi trovano questa porta. Prendi una cosa sola e dimenticati la strada.",
    choices: [
      { label: "La teca di vetro", hint: "Una reliquia: il suo effetto dura tutta la partita.", action: "segreto_reliquia", tag: "Reliquia", condition: !!pickNewRelic(player), disabledNote: "Hai già tutte le reliquie" },
      { label: "Il biglietto con l'angolo grattato", hint: "Vince di sicuro.", action: "segreto_biglietto", tag: "Biglietto" },
      { label: "L'attrezzo sotto il bancone", hint: "Moneta d'Oro, Moneta d'Argento o Plettro.", action: "segreto_grattatore", tag: "Grattatore" },
      leave("Esci senza toccare niente"),
    ],
  };
  const ev = node.secret ? segreto : events[node.type] || events.evento;
  const cat = node.secret ? { label: "Segreto", icon: "🔮", danger: 0 } : NPC_CAT[node.type] || NPC_CAT.evento;

  // La battuta si scrive a macchina
  const [typedChars, setTypedChars] = useState(0);
  const fullText = ev.text;
  const typingDone = typedChars >= fullText.length;
  useEffect(() => { setTypedChars(0); }, [node.type]);
  useEffect(() => {
    if (typedChars >= fullText.length) return;
    const t = setTimeout(() => setTypedChars(c => c + 1), 20);
    return () => clearTimeout(t);
  }, [typedChars, fullText]);

  const [blink, setBlink] = useState(false);
  useEffect(() => {
    const id = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 150);
    }, 2500 + Math.random() * 2000);
    return () => clearInterval(id);
  }, []);

  // Voce a blip mentre il testo si scrive (AudioEngine: rispetta volume e muto)
  useEffect(() => {
    if (typedChars >= fullText.length || typedChars % 2 !== 0) return;
    const ch = fullText[typedChars];
    if (ch === " " || ch === "\n") return;
    AudioEngine.talkBlip((TALK_PITCH[node.type] || 220) + (ch.charCodeAt(0) % 8) * 15);
  }, [typedChars]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <EventStage node={node} ev={ev} cat={cat} bigArt={SPR_BIG[node.type]} blink={blink}
      fullText={fullText} typedText={fullText.slice(0, typedChars)} typingDone={typingDone}
      onSkip={() => { if (!typingDone) setTypedChars(fullText.length); }}
      choices={ev.choices.map(ch => ({ ...ch, isDisabled: ch.condition === false }))}
      onChoice={onChoice} />
  );
}
