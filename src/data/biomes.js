import { C } from "./theme.js";
import { makeGrattatore } from "./items.js";

// ─── BIOME DEFINITIONS ──────────────────────────────────────
export const BIOMES = [
  { id: 0, name: "Tabacchitalia Nord", boss: "Il Broker", color: C.cyan, desc: "Periferia grigia. Qui iniziano tutti, e molti ci restano." },
  { id: 1, name: "Centro Slot(Unico)", boss: "Il Romanaccio", color: C.magenta, desc: "Neon rotti, moquette anni '80 e tassisti che ti fregano." },
  { id: 2, name: "Grattanapoli", boss: "Il Napoletano", color: C.gold, desc: "La capitale del gratta e vinci. 'O problema è tuo." },
  { id: 3, name: "Quartiere Cinese", boss: "Il Drago d'Oro", color: "#ff3333", desc: "Lanterne rosse, incenso e l'ultimo boss." },
];

// ─── SOGLIA D'INGRESSO DEI BOSS ──────────────────────────────
// € minimi per sfidare il boss. Unica fonte per il controllo all'ingresso e per
// il pannello dell'anteprima, che per il Drago diceva €400 mentre l'ingresso ne
// chiedeva 700 (Beta 3): "ACCESSO CONSENTITO", e poi rispedito all'inizio.
export const BOSS_MIN_MONEY = {
  "Il Broker":      200,
  "Il Romanaccio":  300,
  "Il Napoletano":  500,
  "Il Drago d'Oro": 700,
};

// ─── SPRITE DEI BOSS ─────────────────────────────────────────
// Ogni boss ha la sua chiave sprite. Prima solo il Drago d'Oro aveva un'arte
// dedicata: Broker, Romanaccio e Napoletano ricadevano tutti sullo stesso
// `spr-boss`, quindi i tre boss erano visivamente identici.
// Finché l'arte dedicata non esiste il registry non trova `spr-<chiave>` e si
// torna a `spr-boss`: basta aggiungere src/assets/img/spr-<chiave>.webp e lo
// sprite si accende da solo, senza toccare codice.
// `spr-boss` non è un generico: è già il ritratto del Broker (completo, sigaro),
// quindi resta assegnato a lui invece di sprecare un'arte nuova.
export const BOSS_SPRITE = {
  "Il Broker":      "boss",
  "Il Romanaccio":  "romanaccio",
  "Il Napoletano":  "napoletano",
  "Il Drago d'Oro": "drago",
};

// ─── BIOME MODIFIERS — effetto globale per bioma ─────────────
// Applicati all'entrata del bioma. Cambiano il feel senza richiedere nuovo
// gameplay code: uno è economia (shop discount), uno è meta (fortuna start),
// uno è premi (boost vincite), uno è frequenza eventi.
export const BIOME_MODIFIERS = {
  0: {
    emoji: "🌧",
    label: "PIOGGIA BATTENTE",
    desc: "Tabaccai di buon umore: prezzi −10%.",
    shopDiscount: 0.10,
  },
  1: {
    emoji: "💡",
    label: "NEON CALDI",
    desc: "Le luci portano bene: parti con +1 Fortuna per 5 tappe.",
    startFortune: 1,
    startFortuneTurns: 5,
  },
  2: {
    emoji: "🌋",
    label: "VENTO DEL VESUVIO",
    desc: "I biglietti pagano il 10% in più.",
    prizeBoost: 0.10,
  },
  3: {
    emoji: "🏮",
    label: "LANTERNE ROSSE",
    desc: "Per aprire le tappe segrete basta 1 Fortuna, non 2.",
    secretFortuneThreshold: 1,
  },
};

// ─── CEDOLE DEL BROKER — meta-progressione permanente ────────
// Ogni vittoria → scegli 1 di 3 cedole. Portate alla prossima run.
export const CEDOLE = [
  {
    id: "avanzocassa",
    name: "L'Avanzo di Cassa",
    icon: "💰",
    pro: "Parti con €30 in più",
    contro: "La prima unghia parte Graffiata",
    apply: p => ({
      ...p, money: p.money + 30,
      nails: p.nails.map((n,i) => i===0 ? {...n, state:"graffiata"} : n),
    }),
  },
  {
    id: "polizzavita",
    name: "La Polizza Vita",
    icon: "💖",
    pro: "Un'unghia parte Kawaii",
    contro: "Parti con €10 in meno",
    apply: p => ({
      ...p, money: Math.max(0, p.money - 10),
      nails: p.nails.map((n,i) => i===2 ? {...n, state:"kawaii"} : n),
    }),
  },
  {
    id: "prestito",
    name: "Il Prestito del Broker",
    icon: "🤝",
    pro: "Parti con €60 in più",
    contro: "Il primo boss se ne riprende 40",
    apply: p => ({...p, money: p.money + 60, bossDebt: 40}),
  },
  {
    id: "tacchino",
    name: "Il Tacchino di Natale",
    icon: "🦃",
    pro: "Parti con un biglietto gratis",
    contro: "L'ultima unghia parte Marcia",
    apply: p => ({
      ...p, bonusStartCard: "fortunaFlash",
      nails: p.nails.map((n,i) => i===4 ? {...n, state:"marcia"} : n),
    }),
  },
  {
    id: "scontofamiglia",
    name: "Lo Sconto da Parente",
    icon: "🏷️",
    pro: "Dal tabaccaio paghi il 25% in meno",
    contro: "Parti con soli €5",
    apply: p => ({...p, money: 5, shopDiscountMeta: 0.25}),
  },
  {
    id: "unghiadacciaio",
    name: "L'Unghia d'Acciaio",
    icon: "⚔️",
    pro: "Ogni colpo in combattimento fa 1 danno in meno",
    contro: "L'ultima unghia parte Sanguinante",
    apply: p => ({
      ...p, noCombatDegradeMeta: true,
      nails: p.nails.map((n,i) => i===4 ? {...n, state:"sanguinante"} : n),
    }),
  },
  {
    id: "grattarapido",
    name: "Il Grattatore Rapido",
    icon: "⚡",
    pro: "Parti con un Bullone",
    contro: "Le unghie si rovinano una casella prima",
    // Il Bullone è un grattatore: messo tra gli oggetti dello zaino era
    // un id sconosciuto, invisibile e inutilizzabile.
    apply: p => ({
      ...p, fastNailDegradeMeta: true,
      grattatori: [...p.grattatori, makeGrattatore("bullone")],
    }),
  },
  {
    id: "monopolio",
    name: "Il Monopolio",
    icon: "📈",
    pro: "Vincite doppie sui biglietti di livello 1",
    contro: "Dal livello 3 i biglietti costano il doppio",
    apply: p => ({...p, tier1PrizeBoostMeta: 2.0, highCardCostMeta: 2.0}),
  },
];

// ─── BIOME PALETTE — sfondo nero, accenti colorati ──────────
export const BIOME_PALETTE = [
  { // Bioma 0: Tabacchitalia Nord — cyan/blu freddo
    border: "#55ffff", bg: "#000000",
    accent: "#55ffff", panelBg: "#050510", logBg: "#030308", hudBg: "#050510",
  },
  { // Bioma 1: Centro Slot — magenta/viola neon
    border: "#ff55ff", bg: "#000000",
    accent: "#ff55ff", panelBg: "#100510", logBg: "#080308", hudBg: "#100510",
  },
  { // Bioma 2: Grattanapoli — fuoco, rosso/oro
    border: "#ffcc00", bg: "#000000",
    accent: "#ffcc00", panelBg: "#100800", logBg: "#080400", hudBg: "#100800",
  },
  { // Bioma 3: Quartiere Cinese — rosso/oro lanterna
    border: "#ff3333", bg: "#000000",
    accent: "#ff3333", panelBg: "#150000", logBg: "#0a0000", hudBg: "#150000",
  },
];
