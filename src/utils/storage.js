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
  nextVice:          'grattini_nextVice',
  knownPairs:        "grattini_pairs",
  recipes:           'grattini_recipes',
  trophyPins:        'grattini_trophyPins',
  trophyProgress:    'grattini_trophyProgress',
  achievements:      'grattini_achievements',
  cedola:            'grattini_cedola',
  relicsDiscovered:  'grattini_relics_discovered',
  relicsEnabled:     'grattini_relics_enabled',
  vintageLegacy:     'grattini_vintage', // meccanica rimossa: solo per cancellare i vecchi dati
  tokensDiscovered:  'grattini_tokens_discovered', // G-01: catalogo gettoni scoperti
  alltime:           'grattini_alltime',
  totalScratches:    'grattini_totalScratches',
};

export function getStored(key, fallback) {
  try {
    const raw = scratchStorage()?.getItem(key);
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
