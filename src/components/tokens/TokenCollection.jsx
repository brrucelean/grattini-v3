import { TOKENS, TOKEN_RARITY } from "../../data/tokens.js";
import { Pedina } from "../map/Pedina.jsx";
import { KBtn, KRuling, KWindow } from "../kit/Kit.jsx";
import { TokenCard } from "./TokenCard.jsx";

// ─── ALBUM DELLE PEDINE (home → Archivio) ────────────────────────
// Si salva solo il catalogo di quelle trovate almeno una volta.
const ORDER = ["base", "comune", "raro", "maledetto", "cianfrusaglia"];

export function TokenCollection({ discovered = [], onClose }) {
  const all = Object.keys(TOKENS);
  const found = all.filter(id => discovered.includes(id)).length;
  return (
    <KWindow label="Album" title="Le pedine" width={1160} z={99000} onClose={onClose} headRight={<>
      <div style={{ width: 190 }}><div className="k-meter"><span style={{ width: `${(found / all.length) * 100}%` }} /></div></div>
      <span style={{ fontSize: 24 }}>{found}/{all.length}</span>
      <KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn></>}>
      <p style={{ margin: "0 0 20px", fontSize: 18 }}>Una pedina trovata dura una partita. Qui resta il ricordo.</p>
      {ORDER.map(rarity => {
        const ids = all.filter(id => TOKENS[id].rarity === rarity);
        if (!ids.length) return null;
        return (
          <section key={rarity} style={{ marginBottom: 28 }}>
            <KRuling>{TOKEN_RARITY[rarity].label} {ids.filter(id => discovered.includes(id)).length}/{ids.length}</KRuling>
            <div className="k-album" style={{ "--min": "330px", marginTop: 16 }}>
              {ids.map((id, i) => discovered.includes(id)
                ? <TokenCard key={id} id={id} i={i} compact />
                : (
                  <div key={id} className="k-figurine is-off" style={{ flexDirection: "row", textAlign: "left", minHeight: 84 }} aria-label="Pedina da scoprire">
                    <span style={{ filter: "brightness(0) opacity(.55)", padding: "0 10px" }}><Pedina id={id} size={48} /></span>
                    <span style={{ fontSize: 18 }}>Da scoprire</span>
                  </div>
                ))}
            </div>
          </section>
        );
      })}
    </KWindow>
  );
}
