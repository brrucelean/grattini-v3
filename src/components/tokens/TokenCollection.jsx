import { TOKENS } from "../../data/tokens.js";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { LooseTray } from "../inventory/LooseTray.jsx";
import { TokenCard } from "./TokenCard.jsx";

export function TokenCollection({ discovered = [], onClose }) {
  const all=Object.keys(TOKENS);
  const entries=all.filter(id=>discovered.includes(id)).map(id=>({id,key:id,token:true,name:TOKENS[id].name}));
  return <KWindow label="Collezione" title="La scatola delle pedine" width={1130} z={99000} onClose={onClose}
    headRight={<><span style={{fontSize:21}}>{entries.length}/{all.length}</span>
      <KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn></>}>
    <LooseTray kind="shoe" entries={entries} stamp="NUMERO 42" empty="Qui troverai le pedine scoperte in partita.">
      {piece=><TokenCard key={piece.id} id={piece.id} tilt={false}/>}
    </LooseTray>
  </KWindow>;
}
