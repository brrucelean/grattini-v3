// Un solo contatore per dito. Al cambio di biglietto rimangono i segni
// precedenti, anche se la soglia nuova è più bassa. Scatta al prossimo gesto.
export const FIXED_WEAR = 3; // duelli, muro e GrattaMania

export function ticketWear(tier, fast = false, light = false) {
  const base = tier >= 4 ? 2 : tier >= 3 ? 3 : 4;
  return base - (fast ? 1 : 0) + (light ? 1 : 0);
}

// La resistenza dipende dal dito, anche dopo aver perso il premio speciale.
export const isToe = n => n?.hand === "piede" || n?.state === "piede";
export const wearLimit = (nail, threshold) => threshold * (isToe(nail) ? 3 : 1);

export function remainingWear(nail, threshold) {
  if (nail.state === "morta") return 0;
  return Math.max(1, wearLimit(nail, threshold) - (nail.scratchCount || 0));
}
