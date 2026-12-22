import { useState } from "react";
import { TOKENS } from "../../data/tokens.js";
import { Pedina } from "../map/Pedina.jsx";
import { Tooltip } from "../Tooltip.jsx";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { TokenCard } from "./TokenCard.jsx";
import "../shell/shell.css";

// Custodia sotto la mappa. Il clic apre la scheda; il trascinamento porta la
// sola pedina sulla mappa e la rende attiva.
export function TokenDock({ tokens, canSwap = false }) {
  const [detailId, setDetailId] = useState(null);
  if (!tokens) return null;
  const ordered = [tokens.equipped, ...tokens.pouch.filter(id => id !== tokens.equipped)];

  return (
    <>
      <section aria-label="Custodia pedine" className="sh-dock">
        <div className="lead">
          <span className="k-label" style={{ display: "block", marginBottom: 4 }}>Le tue pedine</span>
          {canSwap ? "Trascinane una sulla mappa per usarla" : "Si cambiano solo sulla mappa"}
        </div>
        {[0, 1, 2].map(idx => {
          const id = ordered[idx];
          if (!id) return <div key={`empty-${idx}`} className="sh-token is-empty">Posto libero</div>;
          return (
            <Tooltip key={id} text={`${TOKENS[id].name}\n${TOKENS[id].pro}\nClicca per la scheda.`}>
              <button type="button" className={`sh-token k-tilt k-foil${idx === 0 ? " is-on" : ""}`} data-tilt="" data-audio="coin" draggable={canSwap}
                onDragStart={e => {
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/token", id);
                  const ghost = e.currentTarget.querySelector("[data-token-ghost]");
                  if (ghost) e.dataTransfer.setDragImage(ghost, 22, 22);
                }}
                onClick={() => setDetailId(id)} style={{ cursor: canSwap ? "grab" : "pointer" }}
                aria-label={`${TOKENS[id].name}, ${idx === 0 ? "in uso" : "di riserva"}. Clicca per la scheda o trascina sulla mappa`}>
                <span data-token-ghost style={{ display: "inline-flex", width: 44, height: 44 }}><Pedina id={id} size={44} /></span>
                <span style={{ minWidth: 0 }}>
                  <span className="nm">{TOKENS[id].name}</span>
                  <span className="us">{idx === 0 ? "In uso" : "Di riserva"}</span>
                </span>
              </button>
            </Tooltip>
          );
        })}
      </section>
      {detailId && TOKENS[detailId] && (
        <KWindow title="Pedina" width={560} onClose={() => setDetailId(null)} footer={<KBtn onClick={() => setDetailId(null)}>Chiudi</KBtn>}>
          <TokenCard id={detailId} />
        </KWindow>
      )}
    </>
  );
}
