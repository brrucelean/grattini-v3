import { useRef, useEffect } from "react";

export function useSpacebarShortcut({ screen, victoryRevealed, revealVictory, startGame, handlePreScratch, enterNode, preScratchCount, player, setScreen }) {
  const globalSpaceRef = useRef(null);
  globalSpaceRef.current = () => {
    if (screen === "scratch" || screen === "combat" || screen === "doppioONulla") return;
    if (screen === "title") { startGame(); return; }
    if (screen === "preScratch") {
      if (preScratchCount < 3 && player?.scratchCards.length > 0) handlePreScratch();
      else if (!document.querySelector("[data-broker-offer]")) enterNode();
      return;
    }
    if (screen === "victory" && !victoryRevealed) { revealVictory(); return; }
    if (screen === "gameOver" || screen === "victory") { setScreen("title"); return; }
  };
  useEffect(() => {
    if (screen === "combat") return; // il duello gestisce spazio e tempismo
    const onKey = e => {
      if (e.code !== "Space" || e.repeat || e.defaultPrevented ||
          e.target.closest?.('button,input,select,[role="dialog"]') || document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      globalSpaceRef.current?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen]);
}
