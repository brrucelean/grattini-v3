import { fmtMoney } from "../utils/money.js";
import { favorNames, favorHint, favorOffer } from "../utils/npcFavors.js";
import { stallFor, collectorQuote, priestOffers, blessingTargets } from "../utils/npcEncounters.js";
import { isDamagedNail } from "../utils/nail.js";
import { isToe } from "../utils/wear.js";
import { MAX_ITEMS } from "../data/theme.js";
import { letterFor } from "../utils/letters.js";
import { useState, useEffect } from "react";
import { MACELLAIO_IMPLANTS, CHIRURGO_OSCURO_IMPLANTS, GRATTATORE_DEFS, ITEM_DEFS } from "../data/items.js";
import { pickNewRelic } from "../utils/hasRelic.js";
import { surgeonPrice } from "../utils/shop.js";
import { useReducedMotion } from "../hooks/useReducedMotion.js";
import { AudioEngine } from "../audio.js";
import { CollectorAlbum } from "./event/CollectorAlbum.jsx";
import { CARD_TYPES } from "../data/cards.js";
import { EventStage } from "./event/EventStage.jsx";
import "./event/npcFavors.css";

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
  guantaio:   { label: "Artigiana",   icon: "🧤", danger: 0 },
  evento:     { label: "Evento",      icon: "✦",  danger: 0 },
  zaino:      { label: "Oggetto",     icon: "🎒", danger: 0 },
};

// Tono base della "voce" a blip, per personaggio (gli altri 220 Hz)
const TALK_PITCH = {
  mendicante: 140, spacciatore: 180, bambino: 320, anziana: 160, ladro: 128,
  poliziotto: 166, chirurgo: 252, macellaio: 124, sacerdote: 146,
  stregone: 98, maestroTe: 196, guantaio: 174, streamer: 280, miniboss: 114,
  evento: 132, zaino: 87, segreto: 106,
};

const euro = (n) => `€${fmtMoney(n)}`;

import {thiefBag} from "../utils/thief.js";

export function EventView({ node, player, onChoice }) {
  const bag=thiefBag(player);
  // Una sola estrazione all'ingresso. Prima ogni parola del dialogo
  // consumava un numero casuale, anche quando il personaggio era già deciso.
  const [eventoVariant] = useState(() => {
    if (node.secret || node.type!=="evento" || node._sealedLetter) return "lettore";
    const r = Math.random();
    if (r < 0.34) return "lettore";
    if (r < 0.67) return "moneta";
    return "voce";
  });

  const alive = player.nails.filter(n => n.state !== "morta").length;
  // Costa n euro: prezzo sul talloncino, spenta se non bastano
  const pay = (n) => ({ cost: euro(n), condition: player.money >= n, disabledNote: `Ti mancano €${fmtMoney(Math.max(0,n-player.money))}` });
  // Costa un'unghia: serve averne almeno un'altra viva
  const payNail = { cost: "1 unghia", risk: true, condition: alive > 1, disabledNote: "È l'ultima unghia viva: tienila" };
  const leave = (label = "No, grazie") => ({ label, action: "leave", tag: "Esci" });
  const hatWorks = { label: "Mostra il cappello e passa", hint: "Il Cappello Sbirro si consuma.", action: "cappelloVsLadro", tag: "Sicuro" };

  const stall = stallFor(player);
  const visits = player.npcVisits || {};
  const toolChoice = id => {
    const tool = GRATTATORE_DEFS[id];
    return {label:tool.name, hint:tool.desc, action:"buyGrat_"+id, ...pay(tool.cost)};
  };
  const events = {
    ladro: {
      title: "Ladro di dita",
      text: player.cappelloSbirroWorn ? "Uno sbirro! Scusa capo, non ti avevo riconosciuto!" :
        player.equippedGrattatore?.silent ? "C’è qualcuno? Giurerei d’aver sentito grattare." :
        !bag.accepts ? bag.refusal :
        alive===1 ? "Una sola unghia. Ti conviene lasciarmi qualcosa." :
        "Lo zaino sul gradino. Piano. Se ci infili la mano, resta a me.",
      choices: player.cappelloSbirroWorn ? [hatWorks] : [
        ...(player.equippedGrattatore?.silent ? [{ label: "Passa in silenzio", hint: "Col Plettro in mano non ti sente.", action: "silentBypass", tag: "Sicuro" }] : []),
        { label: "Combatti", hint: "Se vinci tieni il bottino.", action: "fight", tag: "Scontro", risk: true },
        { label: "Dagli un oggetto", hint: "Ne perdi uno a caso dallo zaino e passi.", action: "giveItem", cost: "1 oggetto", condition: bag.accepts, disabledNote: bag.reason },
        { label: "Scappa", hint: bag.risk, action: "flee", tag: "riesci 50%", risk: true },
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
          : "Quelli di sopra ti vendono la speranza. Io ho le copie carbone. Che ti serve?",
        choices: [
          { label: "Erba", hint: "Un ingrediente per i tuoi esperimenti nello zaino.", action: "buyHerb", ...pay(8),
            ...(player.items.length>=MAX_ITEMS?{condition:false,disabledNote:"Zaino pieno. Libera un posto."}:{}) },
          { label: "Biglietto di contrabbando", hint: "Lui dice che paga. La sua faccia dice altro.", action: "buyContra", ...pay(25) },
          { label: "Biglietto «vincente garantito»", hint: "Se è vero, vince. Se è taroccato, niente premio e un'unghia rovinata.", action: "buyFalsoVincente", ...pay(15), risk: true },
          leave(),
        ],
      };
    })(),
    chirurgo: {
      title: "La chirurga di notte",
      text: "Appoggi la mano sul vassoio. Quella messa peggio gliela rifaccio. Ho tre modelli.",
      choices: [
        ...CHIRURGO_OSCURO_IMPLANTS.map(impl => ({ label: impl.name, hint: impl.desc, action: `implant_${impl.id}`, ...pay(surgeonPrice(player, impl.cost)) })),
        leave("Tengo le mie"),
      ],
    },
    mendicante: {
      title: "Il mendicante mistico",
      text: player.money<5?"Hai le tasche vuote. Quanto ci tieni a quelle unghie?":stall.line,
      choices: [
        ...stall.offers.map(({id,price,hint})=>{
          const item=ITEM_DEFS[id],full=item&&player.items.length>=MAX_ITEMS;
          const receipt=!item&&favorHint(player,"scontrino");
          return {label:(item||GRATTATORE_DEFS[id]).name,action:"stall_"+id,
            hint:hint+(receipt?" "+receipt:""),...pay(price),
            ...(full?{condition:false,disabledNote:"Zaino pieno. Libera un posto."}:{})};
        }),
        ...(!player.hasVIP ? [{ label: "Fagli l'elemosina", hint: "Ti dà la Tessera VIP: dal tabaccaio trovi tre biglietti speciali e oggetti rari.", action: "elemosinaVIP", ...pay(5) }] : []),
        { label: "Due biglietti smarriti", hint: "Puzzle e Porta Sfortuna. Perdi la prima unghia viva.", action: "barattoBiglietti", ...payNail },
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
      if (visits < 3 && node._sealedLetter) return letterFor(player);
      const risky = { hint: "Soldi, cure, Fortuna o un biglietto. A volte ci rimette un'unghia.", action: "acceptEvent", tag: "A caso", risk: true };
      const sure = { hint: "+2 Fortuna per 4 tappe, sicuro.", action: "acceptEventPaid", ...pay(10) };
      const blood = { hint: "+2 Fortuna per 5 tappe. Le protezioni assorbono il colpo.", action: "acceptEventNail", ...payNail, cost: "1 colpo",
        ...(!player.nails.some(n=>isDamagedNail(n)||n.state==="sana")?{condition:false,disabledNote:"Serve un’unghia Sana o ferita."}:{}) };
      return {
        lettore: { title: "Il lettore di unghie", text: "Sotto l’unghia c’è un numero. Mi serve un po’ di luce.", choices: [
          { label: "Fatti leggere la mano", ...risky }, { label: "Paga per una lettura buona", ...sure }, { label: "Lasciagli un pezzo d'unghia", ...blood }, leave("Tira dritto")] },
        moneta: { title: "Una moneta per terra", text: "Una moneta sul marciapiede. Ti sta guardando.", choices: [
          { label: "Raccoglila", ...risky }, { label: "Falla benedire", ...sure }, { label: "Graffiala con l'unghia", ...blood }, leave("Lasciala lì")] },
        voce: { title: "Una voce nel vicolo", text: "Mi senti? Non girarti. Ascolta e basta.", choices: [
          { label: "Ascoltala", ...risky }, { label: "Lascia dei soldi a terra", ...sure }, { label: "Falle assaggiare un'unghia", ...blood }, leave("Scappa via")] },
      }[eventoVariant];
    })(),
    miniboss: {
      title: "La campionessa del tabacchino",
      text: "Il mio nome è ancora lì, inciso sul banco. Vuoi scriverci il tuo? Batti me.",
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
        text: "Una telefonata alle tre di notte. Descrizione precisa. Mi faccia vedere le mani.",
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
          { label: fine === 40 ? "Paga la multa doppia" : "Paga la multa", hint: favorHint(player,"verbale") ? "Verbale per lo Streamer o lo Spacciatore." : fine === 40 ? "Il rischio dura 6 tappe." : "Paghi e vai.", action: "pagaMulta", ...pay(fine) },
          ...(player.money < fine ? [
            { label: "Paga con un'unghia", hint: "La prima unghia viva muore.", action: "multaNail", ...payNail },
            ...(!player.cappelloSbirroWorn ? [{ label: "«Non ho un euro»", hint: "Due colpi sulle unghie. Le protezioni contano.", action: "manganellata", cost: "2 colpi", risk: true }] : []),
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
        { label: "«Nonna, no!»", hint: "Strappa le prime due unghie. Smalto e crema non fermano lo strappo.", action: "anzianaStrappaGelosia", cost: "2 unghie", risk: true }] };
      if (alive <= 1) return { title, text: "Madonna santa, che mani. Vieni qui, figliolo. Questa era di mio marito.", choices: [
        { label: "«Grazie, nonna»", hint: "Un'unghia morta torna Graffiata.", action: "anzianaRegala", tag: "Gratis" }] };
      const sacra = !player.anzianaSacraGiven && player.nails.some(n => n.state !== "morta");
      return {
        title,
        text: visits ? "Di nuovo tu. Dammi le mani, vediamo se oggi ho il tocco buono." : "Le mie dita tremano da maggio. Se mi prendi nel momento giusto, te le aggiusto tutte.",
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
      text: !blessingTargets(player,"dona30").length ? "La mia vernice non prende sugli impianti. Torna con un’unghia naturale." : visits.sacerdote > 1 ? "La vernice tiene ancora? Bene. Una mano sopra l’altra, così dura di più."
        : "La prima offerta vale un cero blu. Portalo all’Anziana per le mani o allo Stregone per la Fortuna.",
      choices: [
        ...Object.entries(priestOffers).map(([action, offer], i) => {
          const count=blessingTargets(player,action).length;
          return {
            label:["Una moneta","Un'offerta vera","Un'offerta che si vede"][i],
            hint:`+${offer.fortune} Fortuna per ${offer.turns} tappe. +3 Smalto su ${count===1?"un’unghia naturale":count+" unghie naturali"}.`,
            action, ...pay(offer.cost),
            ...(!count?{condition:false,disabledNote:"Serve un’unghia viva senza impianto."}:{})
          };
        }),
        leave("Non sono credente"),
      ],
    },
    bambino: (() => {
      const used = player.grattedCards || [];
      const quote = collectorQuote(player);
      const missing = quote.rows.find(r => !r.duplicate);
      const n = player.scratchCards.length;
      const owned = player.collectorAlbum?.length || 0;
      return {
        title: "Il bambino collezionista",
        text: missing ? `«${missing.card.name}» mi manca! I doppioni valgono un quinto, minimo 1 €.`
          : used.length ? "Questi li ho tutti. I doppioni valgono un quinto, minimo 1 €."
          : owned ? `Mi hai già dato ${owned === 1 ? "una serie" : owned+" serie"}. Oggi porto i miei doppioni.`
          : n ? "Ho biglietti fuori produzione da anni. Scambiamo? Dai dai dai!"
          : "Niente biglietti? Che noia. Però se vuoi te ne vendo uno raro.",
        choices: [
          {label:"Apri il raccoglitore", hint:used.length ? "Scegli quali biglietti usati vendergli." : "Guarda quali serie gli mancano.",
            action:"bambinoAlbum", tag:owned+"/"+CARD_TYPES.length},
          ...(n ? [
            { label: "Scambia un biglietto", hint: "Ne prende uno a caso e te ne dà uno raro.", action: "bambinoSwap1", cost: "1 biglietto" },
            { label: "Scambia due biglietti", hint: "Ti dà un Maledetto in edizione limitata: se vince, paga metà in più.", action: "bambinoSwap2", cost: "2 biglietti", condition: n >= 2, disabledNote: "Ne hai solo uno" },
          ] : []),
          { label: "Compra un biglietto raro", hint: "Bocca del Drago, Miliardario, Banco 13 o Ruota.", action: "bambinoBuy", ...pay(30) },
          leave("Ciao, piccolo"),
        ],
      };
    })(),
    streamer: (() => {
      const cards = player.scratchCards || [];
      const liveHint = "Se vinci, premio +50%" + (player.items.length < MAX_ITEMS ? " e Clip Virale" : "") +
        (player.liveBandWon ? "" : ". Prima vittoria in diretta, anche Fascia da Polso") + ". Se perdi, paghi fino a €10.";
      return {
        title: "Lo streamer",
        sharedHint: cards.length>1 ? liveHint : null,
        text: !cards.length ? "La chat offre un Porta Sfortuna. Lo gratti qui, in diretta. Ci stai?"
          : visits.streamer > 1 ? "Ci riconoscono le mani. Metti il biglietto qui, sotto la luce."
          : "Sei in diretta. Inquadro solo le mani, promesso. Quale grattiamo?",
        choices: [
          ...(!cards.length ? [{
            label:"Gratta il Porta Sfortuna della chat", action:"streamerGift", ticket:"portaFortuna", tag:"In diretta", risk:true,
            hint:liveHint,
          }] : []),
          ...cards.map((c, i) => ({
            label: `Gratta «${c.name}»`, action: `streamerLive_${i}`, risk: true,
            hint: cards.length>1 ? null : liveHint, ticket:c.id,
            condition: !c.requiresGrattatore || !!player.equippedGrattatore,
            disabledNote: "Prima impugna un grattatore dallo zaino.",
          })),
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
      if (!player.skills?.includes("ambidestri")) return { title, text: "Hai mai sentito grattare mentre dormi? È l’altra mano. Posso svegliarla.", choices: [
        { label: "Impara la Doppia Mano", hint: "5 unghie in più, tutte Graffiate.", action: "learnAmbidestri", ...pay(200) }, leave("Troppo caro")] };
      if (player.nails.some(isToe)) return { title, text: "Hai anche il Piede. Non ho altro da insegnarti. Non lavarlo mai.", choices: [leave("Grazie, maestro")] };
      return { title, text: "Le mani le hai sveglie. Resta il segreto dei piedi. Tieniti il naso.", choices: [
        { label: "Prendi l'Unghia del Piede", hint: "Un solo alluce. Resiste al triplo delle grattate e paga ×3 finché è integro.", action: "unghiaPiede", ...pay(100) }, leave("Passo")] };
    })(),
    maestroTe: {
      title: "Il maestro del tè",
      text: "Per le dita ho tre infusi. Del Drago, invece, parlo a tazza vuota.",
      choices: [
        { label: "Tè verde", hint: "Cura l’unghia viva peggiore, se ferita. +1 Fortuna per 3 tappe.", action: "teVerde", ...pay(5) },
        { label: "Tè del drago", hint: "Cura fino a 2 unghie. +2 Fortuna per 5 tappe.", action: "teDrago", ...pay(15) },
        { label: "Tè imperiale", hint: "Cura tutte le unghie vive. Se naturale, quella in uso ha 3 grattate protette.", action: "teOro", ...pay(40),
          ...(player.nails[player.activeNail]?.implant && !player.nails.some(isDamagedNail)
            ? {condition:false,disabledNote:"Niente da curare. L’impianto non prende lo smalto."} : {}) },
        { label: "Chiedi del Drago d'Oro", hint: "Un consiglio per battere il boss di questo quartiere.", action: "dragoLore", tag: "Gratis" },
        leave("Non ho sete"),
      ],
    },
    guantaio: (() => {
      const has = (player.grattatori || []).some(g => g.id === "guantoBoss");
      return {
        title: "La Guantaia",
        text: has ? "Quello che ti ho cucito è ancora intero. Per gli incontri di strada ho altro."
          : visits.guantaio > 1 ? "Ti ho preso la misura la volta scorsa. Vuoi provare il ferro?"
          : "Mi portano sempre il destro, dopo la sfida. Del sinistro non ho mai visto neanche un bottone.",
        choices: [
          ...(!has ? [
            { label: "Compra il Guanto da BOSS", hint: GRATTATORE_DEFS.guantoBoss.desc, action: "buyGuantoBoss", ...pay(60) },
            { label: "Guanto da BOSS a prezzo ridotto", hint: "Muore la prima unghia viva. Il guanto dura un duello. Se non pari, il boss guadagna 8 scudo.", action: "barattoGuantoBoss", cost: "€20 + unghia", risk: true,
              condition: player.money >= 20 && alive > 1, disabledNote: "Servono €20 e almeno 2 unghie vive" },
          ] : []),
          ...(has || visits.guantaio > 1 ? [toolChoice("guantoFerro"),toolChoice("fasciaPolso")] : []),
          leave(has ? "Lo tengo da parte" : "Troppo caro"),
        ],
      };
    })(),
  };

  // Tappa segreta (aperta con la Fortuna): tre premi, se ne prende uno
  const segreto = {
    title: "Il retrobottega",
    text: "La porta si apre una volta sola. Scegli una cosa. Quando esci, gira il cartello.",
    choices: [
      { label: "La teca di vetro", hint: "Una reliquia: il suo effetto dura tutta la partita.", action: "segreto_reliquia", tag: "Reliquia", condition: !!pickNewRelic(player), disabledNote: "Hai già tutte le reliquie" },
      { label: "Il biglietto con l'angolo grattato", hint: "Vince di sicuro.", action: "segreto_biglietto", tag: "Biglietto" },
      { label: "L'attrezzo sotto il bancone", hint: "Moneta d'Oro, Moneta d'Argento o Plettro.", action: "segreto_grattatore", tag: "Grattatore" },
      leave("Esci senza toccare niente"),
    ],
  };
  const base = node.secret ? segreto : events[node.type] || events.evento;
  const favor = favorOffer(player,node);
  const ev = favor ? {...base,text:favor.text,choices:[favor.choice,...base.choices]} : base;
  const role = node.secret ? { label: "Segreto", icon: "🔮", danger: 0 } : NPC_CAT[node.type] || NPC_CAT.evento;
  const cat = favor ? {...role,label:favorNames[favor.key]+" · "+role.label} : role;

  // Il primo respiro è subito leggibile. Il resto arriva a parole.
  const [typedChars, setTypedChars] = useState(0);
  const fullText = ev.text;
  const calm = useReducedMotion();
  const first = fullText.match(/^.{4,38}?[.?!](?= |$)/u)?.[0].length || fullText.split(" ")[0].length;
  const visible = Math.max(first,typedChars);
  const typingDone = calm || visible >= fullText.length;
  useEffect(() => { setTypedChars(0); }, [fullText]);
  useEffect(() => {
    if (typingDone) return;
    const end=fullText.indexOf(" ",visible+1);
    const delay=/[.!?]$/.test(fullText.slice(0,visible))?150:52;
    const t = setTimeout(() => setTypedChars(end<0?fullText.length:end), delay);
    return () => clearTimeout(t);
  }, [visible, fullText, typingDone]);

  // Voce a blip mentre il testo si scrive (AudioEngine: rispetta volume e muto)
  useEffect(() => {
    if (typingDone) return;
    const ch = fullText[visible-1];
    if (ch === " " || ch === "\n") return;
    AudioEngine.talkBlip((TALK_PITCH[node.secret ? "segreto" : node.type] || 220) + (ch.charCodeAt(0) % 8) * 15);
  }, [typedChars]); // eslint-disable-line react-hooks/exhaustive-deps

  const [albumOpen,openAlbum]=useState(false);
  if (albumOpen && node.type==="bambino") return <CollectorAlbum player={player}
    onBack={()=>openAlbum(false)} onSell={indices=>onChoice("bambinoVendi",indices)}/>;
  return (
    <EventStage node={node} ev={ev} cat={cat} variant={eventoVariant}
      fullText={fullText} typedText={typingDone ? fullText : fullText.slice(0, visible)} typingDone={typingDone}
      onSkip={() => { if (!typingDone) setTypedChars(fullText.length); }}
      choices={ev.choices.map(ch => ({ ...ch, isDisabled: ch.condition === false }))}
      onChoice={action=>action==="bambinoAlbum"?openAlbum(true):onChoice(action)} />
  );
}
