let practice=false;
export const setPractice=value=>{practice=value};
export const isPractice=()=>!!(practice || import.meta.env?.VITE_TICKET_LAB || import.meta.env?.VITE_SHOWCASE);
const scratchStorage = () => isPractice() ? null : localStorage;
// ─── LOCALSTORAGE HELPERS ────────────────────────────────────
// Safe read/write JSON in localStorage. Swallow quota/JSON errors
// silently — meta progression non è critica, meglio un fallback
// che un crash runtime su dispositivi con storage bloccato.
//
// Keys centralizzate qui per evitare typo nei nomi chiave.
export const STORAGE_KEYS = {
  film:              "grattini_film",
  portraits:         "grattini_portraits",
  // Profilo pubblico separato dai salvataggi di collaudo. Le preferenze
  // grafiche sopra restano condivise. Questo prefisso resta stabile.
  tickets:           'grattini_public_tickets',
  nextVice:          'grattini_public_nextVice',
  knownPairs:        "grattini_public_pairs",
  recipes:           'grattini_public_recipes',
  trophyPins:        'grattini_public_trophyPins',
  trophyProgress:    'grattini_public_trophyProgress',
  achievements:      'grattini_public_achievements',
  cedola:            'grattini_public_cedola',
  relicsDiscovered:  'grattini_public_relics_discovered',
  relicsEnabled:     'grattini_public_relics_enabled',
  vintageLegacy:     'grattini_public_vintage', // meccanica rimossa: solo per cancellare i vecchi dati
  tokensDiscovered:  'grattini_public_tokens_discovered', // G-01: catalogo gettoni scoperti
  alltime:           'grattini_public_alltime',
  totalScratches:    'grattini_public_totalScratches',
};

export function getStored(key, fallback) {
  try {
    // Il Banco può consultare solo i tipi sbloccati, mai il resto del profilo.
    const raw = (key===STORAGE_KEYS.tickets ? localStorage : scratchStorage())?.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function setStored(key, value) {
  try { scratchStorage()?.setItem(key, JSON.stringify(value)); } catch {}
}

export function removeStored(key) {
  try { scratchStorage()?.removeItem(key); } catch {}
}

// Variante per contatori numerici (es. totalScratches): evita
// JSON.stringify su interi, usa parseInt + String direttamente.
export function getStoredNumber(key, fallback = 0) {
  try {
    const raw = scratchStorage()?.getItem(key);
    if (raw == null) return fallback;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

export function setStoredNumber(key, value) {
  try { scratchStorage()?.setItem(key, String(value)); } catch {}
}
