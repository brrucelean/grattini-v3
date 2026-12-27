import {redeemGold} from "./gold.js";
import { CARD_BALANCE } from "../data/cards.js";
import { roundMoney } from "./money.js";

// Ledger, saldo e stato del giocatore si aggiornano nello stesso updater puro.
// In React due movimenti possono finire nello stesso render (o essere ricalcolati
// in StrictMode). Osservare solo il delta tra render perderebbe le due causali.
export function openLedger(player) {
  const borrowed = player.bossDebt ? player.money : 0;
  return {
    openingMoney: roundMoney(player.money - borrowed),
    moneyEarned: 0, moneySpent: 0, borrowed, repaid: 0,
  };
}

export function recordBalance(prev, next, place) {
  if (next === prev || next.money === prev.money) return next;
  const money = roundMoney(next.money);
  const delta = roundMoney(money - prev.money);
  const field = delta > 0
    ? ((next.pledge && !prev.pledge) || next.brokerLoan > (prev.brokerLoan || 0) ? "borrowed" : "moneyEarned")
    : ((prev.pledge && !next.pledge) || (prev.brokerLoan && !next.brokerLoan) || (prev.bossDebt && !next.bossDebt) ? "repaid" : "moneySpent");
  const ledger = prev.runLedger || openLedger(prev);
  const newPeak = money > Math.max(prev.peakMoney || 0, prev.money);
  const moment = newPeak && place ? {peakAt:place} : prev.peakAt ? {peakAt:prev.peakAt} : {};
  return {...next, ...moment, ...(next.sealedFor>money?{sealedFor:0}:{}), money, peakMoney:Math.max(prev.peakMoney||0,prev.money,money), runLedger: {...ledger, [field]: roundMoney(ledger[field] + Math.abs(delta))}};
}

export function recordTicket(stats, won, paid = 0) {
  return {
    ...stats,
    cardsScratched: stats.cardsScratched + 1,
    scratchWins: stats.scratchWins + (won ? 1 : 0),
    scratchLosses: stats.scratchLosses + (won ? 0 : 1),
    bestPrize: Math.max(stats.bestPrize || 0, paid),
  };
}

export function ticketHistory(card, prize) {
  return {
    typeId: card.id, tier: CARD_BALANCE[card.id]?.tier || 1,
    isWinner: prize > 0, prize, name: card.name,
  };
}

export function creditMinigame(player, card, amount) {
  return {
    ...redeemGold(player,amount), money: roundMoney(player.money + amount),
    lastWonPrize: amount,
    grattedCards: [...(player.grattedCards || []), ticketHistory(card, amount)],
  };
}
