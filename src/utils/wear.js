// Un solo contatore per dito. Al cambio di biglietto rimangono i segni
// precedenti, anche se la soglia nuova è più bassa. Scatta al prossimo gesto.
export const FIXED_WEAR = 3; // duelli, muro e GrattaMania

export function ticketWear(tier, fast = false) {
  const base = tier >= 4 ? 2 : tier >= 3 ? 3 : 4;
  return fast ? base - 1 : base;
}

export function remainingWear(nail, threshold, countFoot = false) {
  if (nail.state === "morta") return 0;
  const left = threshold - (nail.scratchCount || 0);
  return Math.max(1, countFoot && nail.state === "piede"
    ? Math.min(left, 5 - (nail.piedeUses || 0)) : left);
}
