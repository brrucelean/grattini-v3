import { KBtn, KWindow } from "../kit/Kit.jsx";
import { fmtMoney } from "../../utils/money.js";
import { coinPile } from "../../utils/loose.js";
import { LooseTray, PieceInfo, toolEntries, cashEntry } from "./LooseTray.jsx";

export function Purse({player,onClose}) {
  const entries=[...coinPile(player.money).map(cashEntry), ...toolEntries(player)];
  return <KWindow label="Portamonete" title={"€"+fmtMoney(player.money)} width={1080} z={99990} onClose={onClose}
    headRight={<KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn>}>
    <LooseTray kind="purse" entries={entries} stamp="SPICCIOLI" empty="Sei al verde. Non è rimasto neanche un bottone.">
      {piece=><PieceInfo entry={piece}/>}
    </LooseTray>
  </KWindow>;
}
