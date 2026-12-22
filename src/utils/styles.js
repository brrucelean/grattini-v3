import { C, FONT } from "../data/theme.js";

// ─── SHARED STYLES — contenitore della partita ────────────────────
export const S = {
  container: {
    fontFamily: FONT, color: C.text, height: "100%",
    display: "flex", flexDirection: "column", alignItems: "center",
    padding: "0", boxSizing: "border-box", userSelect: "none",
    imageRendering: "pixelated",
    fontSize: "clamp(13px, 1vw, 16px)", lineHeight: "1.4",
    overflowX: "hidden",
    background: C.bg,
  },
};
