import { counterQuote } from "../utils/carmelo.js";
import {recordMilestone} from "../utils/trophyProgress.js";
import {seriesOffer} from "../utils/cut.js";
import {availableCash} from "../utils/counter.js";
import { C, MAX_ITEMS } from "../data/theme.js";
import { CARD_TYPES } from "../data/cards.js";
import { ITEM_DEFS, GRATTATORE_DEFS, makeGrattatore } from "../data/items.js";
import { generateCard } from "../utils/card.js";
import { roundMoney, fmtMoney } from "../utils/money.js";
import { BROKER_LOAN, printStock, purchaseTicket, shopPriceMult, monopolioMult, cardPrice, itemPrice } from "../utils/shop.js";
import { hasRelic } from "../utils/hasRelic.js";
import { AudioEngine } from "../audio.js";

export function useShopHandlers({ onPurchased, player, gameStats, updatePlayer, addLog, setGameStats, setCardSelectMode, setScreen, setReturnScreen, effectiveFortune, unlockAchievement, setItemFoundModal, currentBiome = 0 }) {
  // Etichette di sconto/rincaro per log e riepilogo ("" se prezzo pieno).
  // Include il gettone equipaggiato (Fiche Blu −10%, Fiche Truccata +15%…).
  const discountLabels = (card = false) => {
    const pct = Math.round((1 - shopPriceMult(player, currentBiome, { card })) * 100);
    if (pct > 0) return { tag: ` [-${pct}%]`, note: `, sconto ${pct}%` };
    if (pct < 0) return { tag: ` [+${-pct}%]`, note: `, rincaro ${-pct}%` };
    return { tag: "", note: "" };
  };

  const pay = (cost) => {
    updatePlayer(p => ({...p, money: roundMoney(p.money - cost)}));
  };

  const handleBuyCard = (cardId) => {
    const type = CARD_TYPES.find(t => t.id === cardId);
    if (!type || !printStock(player,cardId)) return;
    const {cash:finalCost,credit,light} = counterQuote(player,cardId,cardPrice(player,currentBiome,type),currentBiome);
    if (availableCash(player) < finalCost) { AudioEngine.error(); return; }
    const riggedBonus = (cardId === "doppioOnulla" && hasRelic(player, "riggedDice")) ? 0.15 : 0;
    const card = {...generateCard(cardId, effectiveFortune, riggedBonus), light, owned: true};
    updatePlayer(p => purchaseTicket(p, card, finalCost,credit));
    AudioEngine.purchase();
    const { tag, note } = discountLabels(true);
    const mult = monopolioMult(player, type);
    const offer=seriesOffer(player,{id:cardId,paid:finalCost});
    const coupon = credit ? " · buono −€"+fmtMoney(credit)+" · resta €"+fmtMoney(player.carmeloCredit-credit) : "";
    const monopolioSuffix = mult > 1 ? ` [monopolio ×${mult}]` : "";
    addLog(`Comprato: ${type.name} (€${fmtMoney(finalCost)}${tag}${monopolioSuffix})${coupon}`, C.green);
    (onPurchased || setItemFoundModal)?.({
      emoji: type.emoji || "🎟️", name: type.name,
      desc: `${type.desc}\nPremio massimo €${type.maxPrize}.`+(offer?"\n"+offer.name+" · "+offer.hint:""),
      subtitle: `Comprato a €${fmtMoney(finalCost)}${credit?coupon:note}`,
    });
  };

  const handleBuyItem = (itemId) => {
    // Prestito del Broker — speciale
    if (itemId === "__brokerLoan__") {
      updatePlayer(p => ({...p, money: roundMoney(p.money + BROKER_LOAN.advance), brokerLoan: BROKER_LOAN.due}));
      addLog(`Prestito di ${BROKER_LOAN.advance} €. Al prossimo boss restituisci ${BROKER_LOAN.due} €.`, C.gold);
      return;
    }
    const item = ITEM_DEFS[itemId];
    if (!item) return;
    const finalCost = itemPrice(player, currentBiome, item.cost);
    if (availableCash(player) < finalCost) { AudioEngine.error(); return; }
    if (player.items.length >= MAX_ITEMS) { AudioEngine.error(); addLog("Zaino pieno: usa o butta un oggetto.", C.red); return; }
    pay(finalCost);
    AudioEngine.purchase();
    updatePlayer(p => ({...p, items: [...p.items, itemId]}));
    const { tag, note } = discountLabels();
    addLog(`Comprato: ${item.name} (€${finalCost}${tag}).`, C.green);
    (onPurchased || setItemFoundModal)?.({
      emoji: item.emoji, name: item.name,
      desc: item.desc,
      subtitle: `Comprato a €${finalCost}${note}`,
      rarity: item.rarity,
    });
  };

  const handleBuyGrattatore = (gratId) => {
    const def = GRATTATORE_DEFS[gratId];
    if (!def) return;
    const finalCost = itemPrice(player, currentBiome, def.cost);
    if (availableCash(player) < finalCost) { AudioEngine.error(); return; }
    pay(finalCost);
    AudioEngine.purchase();
    updatePlayer(p => ({...p, grattatori: [...p.grattatori, makeGrattatore(gratId)]}));
    const { tag, note } = discountLabels();
    addLog(`Comprato: ${def.name} (€${finalCost}${tag}).`, C.cyan);
    (onPurchased || setItemFoundModal)?.({
      emoji: def.emoji, name: def.name,
      desc: def.desc,
      subtitle: `Comprato a €${finalCost}${note}`,
      rarity: def.rarity,
    });
  };

  const handleSlotResult = ({ type, amount, prizeType }) => {
    if (type === "pay") {
      updatePlayer(p => ({...p, money: roundMoney(p.money - amount)}));
      addLog(`Slot: −€${amount}.`, C.dim);
      recordMilestone("slot",1,unlockAchievement);
      setGameStats(s => ({...s, slotPlays: (s.slotPlays || 0) + 1}));
    } else if (type === "win") {
      updatePlayer(p => ({...p, money: roundMoney(p.money + amount)}));
      if (prizeType === "superjackpot") {
        addLog(`Tre sette: +€${fmtMoney(amount)}!`, C.gold);
        unlockAchievement("triple7");
      } else if (prizeType === "jackpot") addLog(`Slot, tris: +€${fmtMoney(amount)}!`, C.gold);
      else addLog(`Slot, coppia. Rimborso di €${fmtMoney(amount)}.`, C.green);
    }
  };

  const handleShopScratch = () => {
    if (player.scratchCards.length === 0) return;
    setCardSelectMode(true);
    if (setReturnScreen) setReturnScreen("shop");
    setScreen("selectCard");
  };

  return { handleBuyCard, handleBuyItem, handleBuyGrattatore, handleSlotResult, handleShopScratch };
}
