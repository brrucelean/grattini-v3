import { RELIC_DEFS } from "../data/items.js";
import { pick } from "./random.js";

export const hasRelic = (player, effectId) => player?.relics?.some(r => r.effect === effectId);

// Reliquia casuale che il giocatore non ha ancora, come { id, ...def }; null se le ha tutte
export const pickNewRelic = (player) => {
  const owned = new Set((player?.relics || []).map(r => r.id));
  if (player?.pledge) owned.add(player.pledge.relic.id);
  for(const r of player?.forfeited||[])owned.add(r.id);
  const available = Object.keys(RELIC_DEFS).filter(id => !owned.has(id));
  if (available.length === 0) return null;
  const id = pick(available);
  return { id, ...RELIC_DEFS[id] };
};

// Il limite riguarda la partenza. Mini boss, boss e teche potranno ancora
// aggiungere reliquie al giocatore, senza rimpiazzare le due scelte.
export const RELIC_START_SLOTS = 2;

function validIds(ids) {
  return [...new Set(Array.isArray(ids) ? ids : [])]
    .filter(id => typeof id === "string" && Object.hasOwn(RELIC_DEFS,id));
}

export function readRelicLoadout(discovered, enabled) {
  const saved = validIds(enabled);
  // Vecchie partite senza limite: conserva l'ordine di scelta. Un ID attivo
  // è prova della scoperta anche se manca la seconda chiave di salvataggio.
  return {
    discovered: [...new Set([...validIds(discovered), ...saved])],
    enabled: saved.slice(0, RELIC_START_SLOTS),
    overflow: Math.max(0, saved.length - RELIC_START_SLOTS),
  };
}

export function toggleStartingRelic(enabled, discovered, id) {
  if (!Object.hasOwn(RELIC_DEFS, id) || !discovered.includes(id)) return enabled;
  if (enabled.includes(id)) return enabled.filter(r => r !== id);
  return enabled.length < RELIC_START_SLOTS ? [...enabled,id] : enabled;
}
