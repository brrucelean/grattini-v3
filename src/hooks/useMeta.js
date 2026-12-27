import { roundMoney } from "../utils/money.js";
import { useState, useCallback, useRef, useEffect } from "react";
import { readRelicLoadout, toggleStartingRelic } from "../utils/hasRelic.js";
import { ACHIEVEMENTS } from "../data/achievements.js";
import { AudioEngine } from "../audio.js";
import { isPractice, STORAGE_KEYS, getStored, setStored, removeStored } from "../utils/storage.js";

export function useMeta() {
  // Solo trofei che esistono ancora: il "Collezionista Vintage" è stato tolto
  // insieme alla meccanica dei vintage, e falserebbe il conteggio (18/17).
  const [achievements, setAchievements] = useState(() => {
    const stored = getStored(STORAGE_KEYS.achievements, {});
    const known = new Set(ACHIEVEMENTS.map(a => a.id));
    const clean = Object.fromEntries(Object.entries(stored).filter(([id]) => known.has(id)));
    if (Object.keys(clean).length !== Object.keys(stored).length) setStored(STORAGE_KEYS.achievements, clean);
    removeStored(STORAGE_KEYS.vintageLegacy); // vecchia collezione vintage
    return clean;
  });
  const [activeCedola, setActiveCedola] = useState(() => getStored(STORAGE_KEYS.cedola, null));
  const [pendingCedoleOffer, setPendingCedoleOffer] = useState(null);
  const unlocked = useRef(achievements);
  const [queue, enqueue] = useState([]);
  const achievementToast = queue[0];
  useEffect(()=>{
    if(!achievementToast)return;
    AudioEngine.achievementJingle();
    const timer=setTimeout(()=>enqueue(q=>q.slice(1)),3000);
    return ()=>clearTimeout(timer);
  },[achievementToast]);
  const [showTrophies, setShowTrophies] = useState(false);
  const [showReliquie, setShowReliquie] = useState(false);
  const [startingRelics] = useState(() => readRelicLoadout(
    getStored(STORAGE_KEYS.relicsDiscovered, []), getStored(STORAGE_KEYS.relicsEnabled, [])
  ));
  const [discoveredRelics, setDiscoveredRelics] = useState(startingRelics.discovered);
  const [enabledRelics, setEnabledRelics] = useState(startingRelics.enabled);
  const [relicOverflow, setRelicOverflow] = useState(startingRelics.overflow);
  const toggleRelic = id => {
    const next = toggleStartingRelic(enabledRelics, discoveredRelics, id);
    if (next === enabledRelics) return;
    setEnabledRelics(next);
    setRelicOverflow(0);
    setStored(STORAGE_KEYS.relicsDiscovered, discoveredRelics);
    setStored(STORAGE_KEYS.relicsEnabled, next);
  };
  const [showAllTimeStats, setShowAllTimeStats] = useState(false);
  // G-01: catalogo dei gettoni visti almeno una volta (solo vetrina, nessun effetto)
  const [discoveredTokens, setDiscoveredTokens] = useState(() => getStored(STORAGE_KEYS.tokensDiscovered, []));

  const discoverToken = useCallback((tokenId) => {
    setDiscoveredTokens(prev => {
      if (prev.includes(tokenId)) return prev;
      const next = [...prev, tokenId];
      setStored(STORAGE_KEYS.tokensDiscovered, next);
      return next;
    });
  }, []);

  const discoverRelic = useCallback((relicId) => {
    setDiscoveredRelics(prev => {
      if (prev.includes(relicId)) return prev;
      const next = [...prev, relicId];
      setStored(STORAGE_KEYS.relicsDiscovered, next);
      return next;
    });
  }, []);

  const unlockAchievement = useCallback((id) => {
    if(isPractice() || unlocked.current[id])return;
    const trophy=ACHIEVEMENTS.find(a=>a.id===id);
    if(!trophy)return;
    const updated={...unlocked.current,[id]:{unlockedAt:Date.now()}};
    unlocked.current=updated;
    setAchievements(updated);
    setStored(STORAGE_KEYS.achievements,updated);
    enqueue(q=>q.concat(trophy));
  }, []);

  const updateAllTimeStats = useCallback((runStats) => {
    const existing = getStored(STORAGE_KEYS.alltime, {});
    const updated = {
      totalRuns: (existing.totalRuns || 0) + 1,
      totalWins: (existing.totalWins || 0) + (runStats._isWin ? 1 : 0),
      totalMoneyEarned: roundMoney((existing.totalMoneyEarned || 0) + (runStats.moneyEarned || 0)),
      totalCardsScratched: (existing.totalCardsScratched || 0) + (runStats.cardsScratched || 0),
    };
    setStored(STORAGE_KEYS.alltime, updated);
  }, []);

  // Aggiorna anche i conteggi letti direttamente dallo storage dopo un reset parziale.
  const [, refreshCounts] = useState(0);
  // Solo dati locali della metaprogressione; la run in corso non si tocca.
  const resetMeta = useCallback((parts) => {
    if (parts.trophies) {
      unlocked.current={}; enqueue([]); removeStored(STORAGE_KEYS.trophyProgress); removeStored(STORAGE_KEYS.trophyPins);
      setAchievements({}); removeStored(STORAGE_KEYS.achievements);
      removeStored(STORAGE_KEYS.totalScratches); // contatore dei trofei "gratta N volte"
    }
    if (parts.recipes) {removeStored(STORAGE_KEYS.recipes); removeStored(STORAGE_KEYS.knownPairs);}
    if (parts.tickets) removeStored(STORAGE_KEYS.tickets);
    if (parts.cedola) {setActiveCedola(null);removeStored(STORAGE_KEYS.cedola);}
    if (parts.nextVice) removeStored(STORAGE_KEYS.nextVice);
    if (parts.relics) {
      setDiscoveredRelics([]); removeStored(STORAGE_KEYS.relicsDiscovered);
      setEnabledRelics([]); setRelicOverflow(0); removeStored(STORAGE_KEYS.relicsEnabled);
    }
    if (parts.tokens) { setDiscoveredTokens([]); removeStored(STORAGE_KEYS.tokensDiscovered); }
    if (parts.stats) removeStored(STORAGE_KEYS.alltime);
    refreshCounts(n=>n+1);
  }, []);

  return {
    resetMeta,
    achievements, setAchievements,
    activeCedola, setActiveCedola,
    pendingCedoleOffer, setPendingCedoleOffer,
    achievementToast,
    showTrophies, setShowTrophies,
    showReliquie, setShowReliquie,
    discoveredRelics, setDiscoveredRelics, discoverRelic,
    enabledRelics, toggleRelic, relicOverflow,
    showAllTimeStats, setShowAllTimeStats,
    unlockAchievement,
    updateAllTimeStats,
    discoveredTokens, discoverToken,
  };
}
