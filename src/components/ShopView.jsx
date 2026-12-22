import { useState, useEffect, useRef } from "react";
import { ITEM_DEFS, GRATTATORE_DEFS } from "../data/items.js";
import { CARD_TYPES, ticketGuide } from "../data/cards.js";
import { TABACCAIO_LINES } from "../data/art.js";
import { rng } from "../utils/random.js";
import { cardPrice, itemPrice } from "../utils/shop.js";
import { ShopDesk } from "./shop/ShopDesk.jsx";
import { AudioEngine } from "../audio.js";

// ─── SLOT MACHINE ────────────────────────────────────────────
// 6 simboli su 3 rulli: 777 esce 1 volta su 216, un altro tris 5, una coppia 90.
// Resa media di un giro = (100 + 5·50 + 90·5) / 216 = €3,70: a €1 a giro l'RTP
// era del 370% e tirare la leva stampava soldi all'infinito. A €4 torna al
// 92,6%, in linea con i grattini di fascia media.
const SLOT_SYMBOLS = ["🍋","🍒","🔔","💎","7️⃣","⭐"];
const SLOT_SPIN_COST = 4;
const SLOT_PRIZES = { superjackpot: 100, jackpot: 50, small: 5 };

function rollSlot() {
  const reel = () => SLOT_SYMBOLS[Math.floor(rng() * SLOT_SYMBOLS.length)];
  const reels = [reel(), reel(), reel()];
  const [r1, r2, r3] = reels;
  if (r1 === "7️⃣" && r2 === "7️⃣" && r3 === "7️⃣") {
    return { reels, type: "superjackpot", prize: SLOT_PRIZES.superjackpot, text: `Tre sette! +€${SLOT_PRIZES.superjackpot}` };
  }
  if (r1 === r2 && r2 === r3) {
    return { reels, type: "jackpot", prize: SLOT_PRIZES.jackpot, text: `Tris! +€${SLOT_PRIZES.jackpot}` };
  }
  if (r1 === r2 || r2 === r3 || r1 === r3) {
    return { reels, type: "small", prize: SLOT_PRIZES.small, text: `Due uguali: +€${SLOT_PRIZES.small}` };
  }
  return { reels, type: "lose", prize: 0, text: "Niente. Solo rimpianti." };
}

export function ShopView({ player, onBuyCard, onBuyItem, onBuyGrattatore, onLeave, onScratch, onScratchCard, onSlotResult, currentRow=0, currentBiome=0 }) {
  const punchline = useRef(TABACCAIO_LINES[Math.floor(rng() * TABACCAIO_LINES.length)]);

  // ─── SLOT MACHINE STATE ────────────────────────────────────────
  const [slotReels, setSlotReels] = useState(["🎰","🎰","🎰"]);
  const [slotSpinning, setSlotSpinning] = useState(false);
  const [slotResult, setSlotResult] = useState(null);
  const slotIntervalRef = useRef(null);
  // Esito deciso alla leva e accreditato a fine animazione — o subito, se si
  // esce dal negozio mentre i rulli girano (il giro è già stato pagato).
  const pendingSpinRef = useRef(null);
  const onSlotResultRef = useRef(onSlotResult);
  onSlotResultRef.current = onSlotResult;

  const settleSpin = () => {
    const spin = pendingSpinRef.current;
    pendingSpinRef.current = null;
    if (spin?.prize > 0) onSlotResultRef.current({ type: "win", amount: spin.prize, prizeType: spin.type });
    return spin;
  };

  useEffect(() => () => {
    clearInterval(slotIntervalRef.current);
    settleSpin();
  }, []);

  const spinSlot = () => {
    if (slotSpinning || player.money < SLOT_SPIN_COST) return;
    AudioEngine.slotStart();
    onSlotResult({ type: "pay", amount: SLOT_SPIN_COST });
    pendingSpinRef.current = rollSlot();
    setSlotResult(null);
    setSlotSpinning(true);
    let ticks = 0;
    const maxTicks = 22;
    slotIntervalRef.current = setInterval(() => {
      setSlotReels(rollSlot().reels);
      ticks++;
      AudioEngine.slotTick(ticks);
      if (ticks >= maxTicks) {
        clearInterval(slotIntervalRef.current);
        const spin = settleSpin();
        setSlotReels(spin.reels);
        setSlotSpinning(false);
        setSlotResult(spin);
        [0,1,2].forEach((reel) => window.setTimeout(() => AudioEngine.slotStop(reel), reel * 85));
        window.setTimeout(() => AudioEngine.slotResult(spin.type), 280);
      }
    }, 80);
  };

  // ─── CATALOG FILTERS ─────────────────────────────────────────
  const baseCards = [
    CARD_TYPES[0], CARD_TYPES[1], CARD_TYPES[2],
    ...(player.money >= 5  ? [CARD_TYPES[3]] : []),
    ...(player.money >= 10 ? [CARD_TYPES[4]] : []),
    ...(player.money >= 20 ? [CARD_TYPES[5]] : []),
    ...(player.money >= 30 && currentRow >= 3 ? [CARD_TYPES[6]] : []),
    ...(player.money >= 50 && currentRow >= 5 ? [CARD_TYPES[7]] : []),
    ...(player.money >= 100 && currentRow >= 6 ? [CARD_TYPES[8]] : []),
    ...(player.money >= 15 ? [CARD_TYPES[9]] : []),
    ...(player.money >= 20 && player.lastWonPrize > 0 ? [CARD_TYPES[13]] : []),
    ...(player.money >= 20 && currentRow >= 3 ? [CARD_TYPES.find(c => c.id === "jackpotMix")] : []).filter(Boolean),
  ];
  const biomeCardsByBiome = {
    0: ["fortunaFlash","setteEMezzo","portaFortuna","ruota"],
    1: ["ruota","doppioOnulla","jackpotMix"],
    2: ["miliardario","tredici","mappaTesor0"],
    3: ["mahjong","turistaPerSempre","grattaCombina"],
  };
  const biomePromo = (biomeCardsByBiome[currentBiome] || [])
    .map(id => CARD_TYPES.find(c => c.id === id))
    .filter(c => c && player.money >= c.cost);
  const seenIds = new Set(baseCards.map(c => c?.id).filter(Boolean));
  const shopCards = [...baseCards, ...biomePromo.filter(c => !seenIds.has(c.id))];

  const stockSeed = (currentBiome * 1000) + (currentRow * 31) + (player.scratchCards.length * 7);
  const prng = (() => {
    let a = stockSeed | 0;
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = a; t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  })();
  const stock = (arr, p, maxSlots) => {
    if (arr.length === 0) return arr;
    const shuffled = [...arr].sort(() => prng() - 0.5);
    const picked = shuffled.filter(() => prng() < p);
    return picked.slice(0, maxSlots);
  };

  const shopItems = ["cerotto","disinfettante","sigaretta"];
  const shopGrattatori = ["bottone","bullone"];
  const mediumItems = player.money >= 8 ? stock(["sigarettaErba","cremaRinforzante"], 0.50, 2) : [];
  const mediumGrattatori = player.money >= 10 ? stock(["unghiaFinta","coltelloAffilato"], 0.55, 2) : [];
  const sottoBanco = player.money >= 15 ? stock(["giornalettoPorno"], 0.30, 1) : [];
  const rareItems = player.money >= 15 ? stock(["cappelloSbirro","smalto"], 0.30, 1) : [];
  const rareGrattatori = player.money >= 15 ? stock(["plettro","moneta_argento","discoRotto","chiaveOttone","fasciaPolso","guantoFerro"], 0.30, 2) : [];
  const legendaryGrattatori = player.money >= 40 ? stock(["moneta_oro"], 0.12, 1) : [];
  const vipGrattatori = (currentBiome >= 2 && player.money >= 2000) ? ["portaChiavi"] : [];
  const vipItems = player.hasVIP ? ["sieroRicrescita","gettoneLavaggio","manoProtesica"] : [];
  const vipCards = player.hasVIP ? [
    ...(player.money >= 15 ? [CARD_TYPES.find(t=>t.id==="labirinto")] : []),
    ...(player.money >= 25 ? [CARD_TYPES.find(t=>t.id==="grattaCombina")] : []),
    ...(player.money >= 35 ? [CARD_TYPES.find(t=>t.id==="mappaTesor0")] : []),
    ...(currentBiome === 3 && player.money >= 40 ? [CARD_TYPES.find(t=>t.id==="turistaPerSempre")] : []),
  ].filter(Boolean) : [];

  const cardRarity = (card) => {
    const t = card.tier || 1;
    if (t >= 4) return "leggendaria";
    if (t >= 3) return "rara";
    if (t >= 2) return "media";
    return "comune";
  };

  const allGrattatoriIds = [...shopGrattatori, ...mediumGrattatori, ...rareGrattatori, ...legendaryGrattatori, ...vipGrattatori];
  const allConsumabili = [...shopItems, ...mediumItems, ...rareItems, ...sottoBanco];

  // Prezzo mostrato = prezzo pagato (sconti e cedola Monopolio inclusi)
  const priceOfCard = (c) => cardPrice(player, currentBiome, c);
  const priceOfItem = (def) => itemPrice(player, currentBiome, def.cost);

  const tip = (c) => `${ticketGuide(c).how}\nPremio massimo €${c.maxPrize}.${ticketGuide(c).risk ? `\n${ticketGuide(c).risk}` : ""}`;
  const shelf = (ids, defs, extra = {}) => ids.map(id => defs[id] ? { id, def: defs[id], price: priceOfItem(defs[id]), rarity: defs[id].rarity, ...extra } : null).filter(Boolean);
  return (
    <ShopDesk
      player={player}
      punchline={punchline.current}
      cards={shopCards.map(c => ({ card: c, price: priceOfCard(c), rarity: cardRarity(c), tooltip: tip(c) }))}
      vipCards={vipCards.map(c => ({ card: c, price: priceOfCard(c), rarity: "VIP", tooltip: tip(c) }))}
      grattatori={shelf(allGrattatoriIds, GRATTATORE_DEFS).map(g => g.id === "portaChiavi" ? { ...g, rarity: "VIP" } : g)}
      consumabili={shelf(allConsumabili, ITEM_DEFS)}
      vipItems={vipItems.map(id => {
        const def = ITEM_DEFS[id] || GRATTATORE_DEFS[id];
        return def ? { id, def, price: priceOfItem(def), rarity: "VIP", isGrattatore: !ITEM_DEFS[id] } : null;
      }).filter(Boolean)}
      slot={{ reels: slotReels, spinning: slotSpinning, result: slotResult, cost: SLOT_SPIN_COST, prizes: SLOT_PRIZES,
        canPay: player.money >= SLOT_SPIN_COST, onSpin: spinSlot }}
      broker={{ offer: !player.brokerLoan && player.money < 30, debt: player.brokerLoan || 0, onAccept: () => onBuyItem("__brokerLoan__") }}
      onBuyCard={onBuyCard} onBuyItem={onBuyItem} onBuyGrattatore={onBuyGrattatore}
      onScratch={onScratch} onScratchCard={onScratchCard} onLeave={onLeave}
    />
  );
}
