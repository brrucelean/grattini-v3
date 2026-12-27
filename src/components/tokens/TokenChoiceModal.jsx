import {useState} from "react";
import { pouchCapacity } from "../../utils/tokens.js";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { TokenBench } from "./TokenBench.jsx";

// Se nel quartiere non hai preso nessuna pedina, il boss ne lascia due comuni
// e ne tieni una.
export function TokenChoiceModal({ ids, tokens, onPick, title = "Il boss lascia due pedine", sub = "In questo quartiere non ne avevi trovata nessuna. Tienine una." }) {
  const [picked,select]=useState(null);
  const selected=ids.includes(picked)?picked:ids[0];
  return (
    <KWindow label={tokens && `Portapedine · ${tokens.pouch.length}/${pouchCapacity(tokens)}`} title={title} width={880} z={99995}>
      <p style={{ margin: "0 0 20px", fontSize: 19 }}>{sub}</p>
      <TokenBench ids={ids} selected={selected} onSelect={select} label={()=>"Premio"}>
        <KBtn onClick={()=>onPick(selected)}>Prendo questa</KBtn>
      </TokenBench>
    </KWindow>
  );
}
