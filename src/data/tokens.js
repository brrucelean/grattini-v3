// ─── GETTONI DEL DESTINO (G-01) ──────────────────────────────
// Catalogo dati delle pedine della mappa. Solo numeri e testi: tutta la
// logica sta in src/utils/tokens.js, così nessun componente deve sapere cosa
// fa un gettone. Design completo: docs/G-01-MAP-TOKENS.md.

export const POUCH_SIZES = [3, 5, 10]; // inizio, primo boss, secondo boss
export const BASE_TOKEN = "ottone";

// Gettoni ottenibili nel gioco (Pedinaro, zaini, boss). Da quando tutti gli
// effetti sono collegati e verificati (tests/token-effects.test.js), tutti.
// Per togliere un gettone dal gioco senza cancellarlo: toglilo da qui.

// Il Pedinaro (fase 4): baratto e prima visita.
export const PEDINARO = {
  barterRatio: 0.6,   // il gettone che dai deve valere almeno il 60% di quello che prendi
  barterTickets: 2,   // oppure 2 biglietti dalla tasca
};

// Tetti globali, applicati in un solo punto (utils/tokens.js).
export const TOKEN_CAPS = {
  maxDiscount: 0.35,        // sconto complessivo massimo sui prezzi
  maxMoneyBonus: 0.50,      // bonus complessivo massimo sui moltiplicatori di premio
  minSecretThreshold: 1,    // la soglia Fortuna dei nodi segreti non scende sotto
};

// price: costo dal Pedinaro · dup: € se lo trovi già posseduto ·
// weight: peso di pesca nell'offerta del Pedinaro.
export const TOKEN_RARITY = {
  base:          { label: "Base",          price: 0,  dup: 0,  weight: 0 },
  comune:        { label: "Comune",        price: 25, dup: 8,  weight: 55 },
  raro:          { label: "Raro",          price: 45, dup: 15, weight: 25 },
  maledetto:     { label: "Maledetto",     price: 60, dup: 20, weight: 8 },
  cianfrusaglia: { label: "Stravagante",   price: 15, dup: 5,  weight: 12 },
};

// Colore della rarità su schede e zaino.
export const TOKEN_RARITY_COLOR = {
  base: "#f2cf44", comune: "#b9c0c8", raro: "#5aa8ff", maledetto: "#d05aff", cianfrusaglia: "#e0894a",
};

export const DANGER_NODES = ["ladro", "miniboss", "spacciatore", "poliziotto"];
export const SAFE_NODES = ["locanda", "tabaccaio", "mendicante", "sacerdote", "chirurgo"];
export const COMBAT_NODES = ["ladro", "miniboss", "boss"];

// pro / contro / quando: le tre righe della scheda, testo per il giocatore.
// Tutti i numeri che la logica legge stanno in `n`.
// visual: effetto grafico mentre è la pedina (components/tokens/tokenVisuals.js).
// todo:   l'effetto di gioco non è ancora collegato (la grafica sì).
export const TOKENS = {
  // ── Base ──
  ottone: { name: "Gettone d'Ottone", rarity: "base",
    pro: "Nessuno",
    contro: "Nessuno",
    quando: "Sempre" },

  // ── Comuni ──
  ficheBlu: { name: "Fiche Blu", rarity: "comune",
    pro: "Oggetti e grattatori −25% dal tabaccaio",
    contro: "Bottini −10%",
    quando: "Dal tabaccaio e dopo gli scontri",
    n: { gearDelta: -0.25, combatRewardDelta: -0.10 } },
  monetaVicolo: { name: "Moneta del Vicolo", rarity: "comune",
    pro: "+€8 se vinci in una tappa pericolosa",
    contro: "La locanda costa €5 in più",
    quando: "Scontri e locanda",
    n: { dangerWinMoney: 8, locandaFlat: 5 } },
  bigliaBambino: { name: "Biglia del Bambino", rarity: "comune",
    pro: "Un biglietto gratis al primo evento",
    contro: "Se ne hai 5 o più, ne perdi uno a ogni quartiere",
    quando: "Una volta a quartiere",
    n: { ticketLimit: 5 } },
  telefono: { name: "Gettone del Telefono", rarity: "comune",
    pro: "Con €1 apri la tappa segreta più vicina",
    contro: "Una volta su 5 sbagli numero",
    quando: "Quando vuoi, una volta a quartiere",
    n: { charges: 1, cost: 1, wrongNumberP: 0.2 } },
  magnetica: { name: "Pedina Magnetica", rarity: "comune",
    pro: "+€1 a ogni tappa. Con il Bullone blocchi due STOP al Miliardario",
    contro: "Raddoppia il tiro Polizia sulla prossima mappa",
    quando: "A ogni tappa",
    n: { perNodeMoney: 1, poliziottoChance: 0.14 } },
  sassolino: { name: "Sassolino", rarity: "comune",
    pro: "Furti di denaro dimezzati. 50% di salvare un oggetto",
    contro: "Vista mare e Suite curano un’unghia in meno",
    quando: "Furti e locanda",
    n: { theftMult: 0.5, locandaHealLoss: 1 } },

  // ── Rari ──
  dado: { name: "Dado Scheggiato", rarity: "raro",
    pro: "Apri una strada in più sulla mappa",
    contro: "Quella tappa diventa élite",
    quando: "Quando vuoi, una volta a quartiere",
    n: { charges: 1, minRow: 1, maxRow: 7 } },
  santino: { name: "Santino Plastificato", rarity: "raro",
    pro: "Annulla una multa, un furto o una maledizione",
    contro: "Poi −1 Fortuna per 3 tappe",
    quando: "Da solo, una volta a quartiere",
    n: { charges: 1, fortunePenalty: -1, penaltyNodes: 3 } },
  ficheTruccata: { name: "Fiche Truccata", rarity: "raro",
    pro: "Le tappe segrete chiedono 1 Fortuna in meno",
    contro: "Tabaccai +15%",
    quando: "Mappa e tabaccaio",
    n: { secretDelta: -1, shopDelta: 0.15 } },
  mezzoCorno: { name: "Mezzo Corno", rarity: "raro",
    pro: "+1 Fortuna nelle colonne pari",
    contro: "−1 Fortuna nelle colonne dispari",
    quando: "A ogni tappa" },
  denteOro: { name: "Dente d'Oro", rarity: "raro",
    pro: "Chirurgo e Macellaio −20%",
    contro: "−€5 se perdi uno scontro",
    quando: "Operazioni e duelli",
    n: { surgeonDelta: -0.20, lossMoney: -5 } },
  autoscontro: { name: "Gettone dell'Autoscontro", rarity: "raro",
    pro: "25% di evitare una tappa pericolosa",
    contro: "Finisci in quella accanto, a caso",
    quando: "Tappe pericolose",
    n: { bounceP: 0.25 } },
  testaCroce: { name: "Testa o Croce", rarity: "raro",
    pro: "Metà delle volte i tabaccai fanno −20%",
    contro: "L'altra metà fanno +20%",
    quando: "Quando entri dal tabaccaio",
    n: { swing: 0.20 } },

  // ── Maledetti ──
  nero: { name: "Gettone Nero", rarity: "maledetto",
    pro: "Duelli élite ×3 anziché ×2",
    contro: "Fino a 2 tappe élite in più",
    quando: "Tappe élite",
    n: { eliteRewardDelta: 0.5, extraElites: 2 } },
  contraffatto: { name: "Gettone Contraffatto", rarity: "maledetto",
    pro: "Vale il triplo. Se lo cedi in baratto ricevi anche €15",
    contro: "Il poliziotto lo prende e paghi €20",
    quando: "Pedinaro e poliziotto",
    n: { barterMult: 3, barterChange: 15, fine: 20 }, barterOnly: true },
  incollata: { name: "Moneta Incollata", rarity: "maledetto",
    pro: "+1 Fortuna",
    contro: "Non la puoi togliere per 3 tappe",
    quando: "Sempre",
    n: { fortune: 1, lockNodes: 3 } },
  debito: { name: "Pedina del Debito", rarity: "maledetto",
    pro: "+€30 la prima volta che la usi",
    contro: "Finché ce l'hai la locanda costa €10 in più",
    quando: "Subito, poi in locanda",
    n: { advance: 30, locandaFlat: 10 }, pouchWide: true, barterOnly: true },

  // ── Stravaganti: strani ma utili ──
  lira99: { name: "Lira del '99", rarity: "cianfrusaglia",
    pro: "€20 se accettata. 20%, poi 40%, 60%, 80% sui rifiuti",
    contro: "Primo no del quartiere, −1 Fortuna per 3 tappe",
    quando: "Quando entri dal tabaccaio",
    n: { acceptP: 0.20, maxP: 0.80, value: 20, shameFortune: -1 } },
  invisibile: { name: "Pedina Invisibile", rarity: "cianfrusaglia",
    pro: "Salti il primo Ladro che incontri con questa pedina",
    contro: "Il tabaccaio non ti fa sconti",
    quando: "Una volta a quartiere",
    n: { charges: 1 }, visual: "fantasma" },
  sorpresina: { name: "Sorpresina", rarity: "cianfrusaglia",
    pro: "Al primo boss battuto diventa una pedina nuova",
    contro: "Prima non fa niente",
    quando: "Dopo un boss", pouchWide: true },
  ferroStiro: { name: "Ferro da Stiro", rarity: "cianfrusaglia",
    pro: "Ogni 5 tappe tranquille, +€20 e azzeri l’usura parziale delle dita",
    contro: "Se combatti riparti da zero",
    quando: "A ogni tappa",
    n: { every: 5, money: 20 } },
  spumante: { name: "Tappo di Spumante", rarity: "cianfrusaglia",
    pro: "+€10 alla prima tappa in cui la usi",
    contro: "Un ladro in più sulla mappa",
    quando: "Una volta a quartiere",
    n: { money: 10, extraLadri: 1 }, visual: "coriandoli" },
  flipper: { name: "Gettone del Flipper", rarity: "cianfrusaglia",
    pro: "+€15 per tre tappe uguali o un rimbalzo (es. Ladro, Locanda, Ladro)",
    contro: "Alla quarta uguale va in tilt per una tappa",
    quando: "A ogni tappa",
    n: { comboAt: 3, money: 15, tiltAt: 4 } },

  // ── Visivi: cambiano come vedi il gioco, e servono ──
  madreperla: { name: "Gettone di Madreperla", rarity: "raro",
    pro: "Vincite dei biglietti +15%",
    contro: "Un ladro in più sulla mappa",
    quando: "Sempre",
    n: { scratchWinDelta: 0.15, extraLadri: 1 }, visual: "madreperla" },
  prisma: { name: "Prisma di Cristallo", rarity: "comune",
    pro: "+1 Fortuna negli eventi",
    contro: "Dopo una sconfitta si spegne per 2 tappe",
    quando: "Eventi",
    n: { eventFortune: 1, crackNodes: 2 }, visual: "prisma" },
  pellicola: { name: "Pellicola 35mm", rarity: "comune",
    pro: "Bottino +20% da Ladri e Spacciatori. +€35 al terzo rivale diverso battuto",
    contro: "Ogni scontro costa €3",
    quando: "Un rullino da 3 ritratti per partita",
    n: { dangerRewardDelta: 0.20, combatCost: 3, contactBonus:35 }, visual: "pellicola" },
  umore: { name: "Gettone dell'Umore", rarity: "comune",
    pro: "Con le unghie rovinate la locanda costa −20%",
    contro: "Con più di €100 i tabaccai costano +10%",
    quando: "Sempre",
    n: { painLocandaDelta: -0.20, richAt: 100, richShopDelta: 0.10 }, visual: "umore" },
  aura: { name: "Gettone Aura", rarity: "raro",
    pro: "Se incassi almeno €20, +1 Fortuna per 2 tappe",
    contro: "Duello perso, −1 Fortuna per 2 tappe",
    quando: "Conta l’ultimo effetto",
    n: { winAt: 20, fortune: 1, nodes: 2 }, visual: "aura" },
  retino: { name: "Retino Tipografico", rarity: "comune",
    pro: "Biglietti −10%. Con il Disco Rotto anticipi il Bis",
    contro: "−10% sui premi di fascia massima. Sul Miliardario da €340 prima dei bonus globali.",
    quando: "Tabaccaio e biglietti",
    n: { cardPriceDelta: -0.10, maxPrizeDelta: -0.10 }, visual: "retino" },
  mercurio: { name: "Goccia di Mercurio", rarity: "maledetto",
    pro: "Ferma un colpo alle unghie. Si somma all’Occhio di Tigre",
    contro: "Ogni 5 tappe un'unghia peggiora",
    quando: "Scontri",
    n: { every: 5 }, visual: "mercurio" },
  vhs: { name: "Gettone VHS", rarity: "raro",
    pro: "Persa l’ultima unghia in duello, ricominci con un dito sano",
    contro: "Scala €10 in automatico. Senza fondi non riparti",
    quando: "Una volta per quartiere",
    n: { charges: 1, rewindCost: 10 }, visual: "vhs" },
  cassa: { name: "Mini cassa Bluetooth", rarity: "cianfrusaglia",
    pro: "Batteria trap sul tema originale. +€4 dallo Streamer",
    contro: "Occupa un posto in custodia",
    quando: "Quando la usi come pedina",
    n: { tip: 4 } },
  specchietto: { name: "Specchietto del Barbiere", rarity: "comune",
    pro: "Tabaccai −15%",
    contro: "La mappa va da destra a sinistra",
    quando: "Mappa e tabaccaio",
    n: { shopDelta: -0.15 }, visual: "specchio" },
};

export const TOKEN_RELEASE = Object.keys(TOKENS);

// Probabilità che un NPC regali davvero la sua pedina quando fai la scelta
// giusta: "non sempre" (proprietario, 2026-09-19). Se non la dà, può darla
// alla visita dopo nello stesso quartiere.
export const NPC_GIFT_CHANCE = 0.6;

// Regali degli NPC: esempi di partenza, uno per NPC e bioma.
export const NPC_TOKEN_GIFTS = {
  sacerdote:   "santino",
  bambino:     "bigliaBambino",
  spacciatore: "nero",
  poliziotto:  "ficheBlu",
  vecchio:     "dado",
  streamer:    "vhs",
  anziana:     "incollata",
};

// A cosa serve ogni gettone: filtri della modalità debug e del catalogo.
// utile = cambia soldi, fortuna o percorso · simpatico = ha una trovata
// divertente · visivo = cambia come vedi il gioco.
export const TOKEN_TAGS = {
  ottone: [],
  cassa: ["utile", "simpatico"],
  ficheBlu: ["utile"],
  monetaVicolo: ["utile"],
  bigliaBambino: ["utile", "simpatico"],
  telefono: ["utile", "simpatico"],
  magnetica: ["utile"],
  sassolino: ["utile"],
  dado: ["utile"],
  santino: ["utile", "simpatico"],
  ficheTruccata: ["utile"],
  mezzoCorno: ["utile", "simpatico"],
  denteOro: ["utile", "simpatico"],
  autoscontro: ["utile", "simpatico"],
  testaCroce: ["utile", "simpatico"],
  nero: ["utile"],
  contraffatto: ["utile", "simpatico"],
  incollata: ["utile"],
  debito: ["utile"],
  lira99: ["utile", "simpatico"],
  invisibile: ["utile", "simpatico", "visivo"],
  sorpresina: ["utile", "simpatico"],
  ferroStiro: ["utile", "simpatico"],
  spumante: ["utile", "simpatico", "visivo"],
  flipper: ["utile", "simpatico"],
  madreperla: ["utile", "visivo"],
  prisma: ["utile", "simpatico", "visivo"],
  pellicola: ["utile", "simpatico", "visivo"],
  umore: ["utile", "simpatico", "visivo"],
  aura: ["utile", "visivo"],
  retino: ["utile", "visivo"],
  mercurio: ["utile", "simpatico", "visivo"],
  vhs: ["utile", "simpatico", "visivo"],
  specchietto: ["utile", "simpatico", "visivo"],
};
