import {Centone} from "./Centone.jsx";
import { KBtn, KWindow } from "../kit/Kit.jsx";
const cash=n=>n.toLocaleString("it-IT",{maximumFractionDigits:2});
import { wallet,bundles } from "../../utils/wallet.js";
import { LooseTray, PieceInfo, cashEntry } from "./LooseTray.jsx";
import "./cashWallet.css";

export function Purse({player,onClose}) {
  const {hundreds,coins}=wallet(player.money);
  const entries=coins.map(cashEntry);
  const stacks=bundles(hundreds);
  stacks.forEach((amount,i)=>{
    const at=Math.floor((i+.5)*(coins.length+stacks.length)/stacks.length);
    entries.splice(at,0,{key:"centone"+i,name:amount===1?"Centone di Carmelo":amount+" × €100",
      paper:<span className="centone" data-stack={amount>1}><Centone/></span>,coin:{value:amount*10000},
      desc:amount===1?"Cento euro, parola di Carmelo.":"Mazzetta da €"+cash(100*amount)+". Parola di Carmelo."});
  });
  return <KWindow label="Portamonete" title={"€"+cash(player.money)} width={1080} z={99990} onClose={onClose}
    headRight={<KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn>}>
    <LooseTray kind="purse" entries={entries} stamp={hundreds?"CONTANTI":"SPICCIOLI"} empty="Sei al verde. Niente spiccioli.">
      {piece=><PieceInfo entry={piece}/>}
    </LooseTray>
  </KWindow>;
}
