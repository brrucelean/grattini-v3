// Il Miliardario ha sempre cinque STOP. Ogni casella scoperta finché si
// può ancora incassare è sicura. Il Disco Rotto ne pesca due senza ripetizioni.
export const STOP_COUNT = 5;

export function collectRisk(remaining, doubleCell = false) {
  if (remaining <= STOP_COUNT) return 1;
  const safe = remaining - STOP_COUNT;
  const avoid = safe / remaining * (doubleCell ? (safe - 1) / (remaining - 1) : 1);
  return 1 - avoid;
}
