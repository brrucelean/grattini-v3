import { C } from "../../data/theme.js";
import { SH } from "../shell/shellTokens.js";
import { BIOME_THEME, GOLD, dither } from "../map/mapTheme.js";
import { KBtn, KScreen } from "../kit/Kit.jsx";

// ─── ADATTATORE DEL KIT SERIE 97 ────────────────────────────────
// Le schermate di passaggio (Doppio o Nulla, cella, cedole, fine partita)
// chiamano questi nomi: qui diventano pezzi del kit condiviso (kit/kit.css).

const T = BIOME_THEME[0];
export const MK = {
  bg: dither(T.board, T.board2),
  panel: T.marquee, line: SH.line, lineHi: SH.lineHi,
  txt: C.text, ink: T.ink, dim: C.dim, accent: T.accent,
  red: C.red, green: C.green, gold: GOLD,
};
export const mkPanel = (edge = MK.line) => ({ background: MK.panel, boxShadow: `inset 0 0 0 2px ${edge}, ${SH.shadow}` });

export function MkButton({ kind = "primary", ...rest }) {
  return <KBtn kind={kind === "danger" ? "red" : kind === "secondary" ? "plain" : ""} {...rest} />;
}

export function MkScreen({ children, width = 1000, style }) {
  return <KScreen width={width} rays style={style}>{children}</KScreen>;
}

export function MkTitle({ label, title, sub, color }) {
  return (
    <div className="k-drop" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center" }}>
      {label && <span className="k-stamp">{label}</span>}
      <h2 className="k-title" style={{ fontSize: 54, color }}>{title}</h2>
      {sub && <span style={{ fontSize: 18, lineHeight: 1.35, textWrap: "balance" }}>{sub}</span>}
    </div>
  );
}
