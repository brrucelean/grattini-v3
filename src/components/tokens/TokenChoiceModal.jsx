import { pouchCapacity } from "../../utils/tokens.js";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { TokenCard } from "./TokenCard.jsx";

// Se nel quartiere non hai preso nessuna pedina, il boss ne lascia due comuni
// e ne tieni una.
export function TokenChoiceModal({ ids, tokens, onPick, title = "Il boss lascia due pedine", sub = "In questo quartiere non ne avevi trovata nessuna. Tienine una." }) {
  return (
    <KWindow label={tokens && `Portapedine · ${tokens.pouch.length}/${pouchCapacity(tokens)}`} title={title} width={880} z={99995}>
      <p style={{ margin: "0 0 20px", fontSize: 19 }}>{sub}</p>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${ids.length}, minmax(0,1fr))`, gap: 20, paddingBottom: 12 }}>
        {ids.map((id, i) => (
          <div key={id} className="k-deal" style={{ "--i": i, display: "flex", flexDirection: "column", gap: 16 }}>
            <TokenCard id={id} />
            <KBtn onClick={() => onPick(id)}>Prendo questa</KBtn>
          </div>
        ))}
      </div>
    </KWindow>
  );
}
