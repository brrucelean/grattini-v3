import { memo } from "react";
import { NewsTicker } from "../NewsTicker.jsx";
import "./shell.css";

// ─── NOTIZIE DEL QUARTIERE — striscia a tutta larghezza ──────────
export const TickerRow = memo(function TickerRow({ currentBiome }) {
  return <div role="marquee" aria-label="Notizie del quartiere" className="sh-ticker"><NewsTicker currentBiome={currentBiome} flat /></div>;
});
