import { BIOMES, BOSS_MIN_MONEY } from "../../data/biomes.js";
import { CARD_TYPES } from "../../data/cards.js";
import { GRATTATORE_DEFS, ITEM_DEFS } from "../../data/items.js";
import { roundMoney } from "../../utils/money.js";
import { cardPrice, itemPrice } from "../../utils/shop.js";

const localTickets = [
  ["fortunaFlash", "setteEMezzo", "portaFortuna", "ruota"],
  ["ruota", "doppioOnulla", "jackpotMix"],
  ["miliardario", "tredici", "mappaTesor0"],
  ["mahjong", "turistaPerSempre", "grattaCombina"],
];
const ticketById = new Map(CARD_TYPES.map(c => [c.id, c]));

// La merce resta sul banco anche quando il saldo cambia. La tappa determina
// l'assortimento, il portafoglio determina solo il prezzo e la possibilità di comprare.
function drawStock(seed) {
  function random() {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ seed >>> 15, seed | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  return (ids, chance, limit) => {
    // Mescola senza dipendere dall'algoritmo di ordinamento del browser.
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids.filter(() => random() < chance).slice(0, limit);
  };
}

export function shopStock(player, biome, row, visit, showcase = false) {
  const draw = drawStock(biome * 100000 + row * 1000 + visit);
  const items = [
    "cerotto", "disinfettante", "sigaretta",
    ...draw(["cremaRinforzante"], .50, 1),
    ...draw(["cappelloSbirro", "smalto"], .30, 1),
    ...draw(["giornalettoPorno"], .30, 1),
  ];
  const tools = [
    "bottone", "bullone",
    ...draw(["unghiaFinta", "coltelloAffilato"], .55, 2),
    ...draw(["plettro", "moneta_argento", "discoRotto", "chiaveOttone", "fasciaPolso", "guantoFerro"], .30, 2),
    ...draw(["moneta_oro"], .12, 1),
    ...(biome >= 2 ? ["portaChiavi"] : []),
  ];
  const cards = showcase ? CARD_TYPES : [...new Set([
    "fortunaFlash", "setteEMezzo", "portaFortuna", "fintoMilionario", "puzzle", "boccaDrago",
    ...(row >= 3 ? ["miliardario"] : []),
    ...(row >= 5 ? ["tredici"] : []),
    ...(row >= 6 ? ["maledetto"] : []),
    "ruota",
    ...(player.lastWonPrize > 0 ? ["doppioOnulla"] : []),
    ...(row >= 3 ? ["jackpotMix"] : []),
    ...localTickets[biome],
  ])].map(id => ticketById.get(id));
  const vip = player.hasVIP ? [
    "labirinto", "grattaCombina", "mappaTesor0",
    ...(biome === 3 ? ["turistaPerSempre"] : []),
  ] : [];
  const ticket = card => ({ card, price: cardPrice(player, biome, card) });
  const piece = (id, def) => ({ id, def, rarity: def.rarity, price: itemPrice(player, biome, def.cost) });
  return {
    cards: cards.map(ticket),
    vipCards: vip.map(id => ({ ...ticket(ticketById.get(id)), rarity: "VIP" })),
    grattatori: tools.map(id => piece(id, GRATTATORE_DEFS[id])),
    consumabili: items.map(id => piece(id, ITEM_DEFS[id])),
    vipItems: player.hasVIP ? ["sieroRicrescita", "gettoneLavaggio", "manoProtesica"].map(id => ({
      ...piece(id, ITEM_DEFS[id] || GRATTATORE_DEFS[id]), rarity: "VIP", isGrattatore: !!GRATTATORE_DEFS[id],
    })) : [],
  };
}

// La soglia è verificata all'ingresso, prima del rimborso dell'eventuale prestito.
export function bossBudget(biome, money, price = 0) {
  const boss = BIOMES[biome].boss;
  const target = BOSS_MIN_MONEY[boss];
  const balance = roundMoney(money - price);
  return { boss, target, balance, gap: roundMoney(target - balance) };
}
