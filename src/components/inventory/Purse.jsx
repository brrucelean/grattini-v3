import {useId} from "react";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { fmtMoney } from "../../utils/money.js";
import { wallet,bundles } from "../../utils/wallet.js";
import { assetUrl } from "../../assets/registry.js";
import { LooseTray, PieceInfo, cashEntry } from "./LooseTray.jsx";
import "./cashWallet.css";

function Centone(){
  const oval=useId(),stripes=useId();
  return <svg viewBox="0 0 450 196" aria-hidden="true">
    <defs>
      <clipPath id={oval}><ellipse cx="187" cy="99" rx="60" ry="73"/></clipPath>
      <pattern id={stripes} width="6" height="5" patternUnits="userSpaceOnUse"><path d="M0 4Q3 0 6 4" stroke="#1b614f" opacity=".36" fill="none"/></pattern>
    </defs>
    <rect width="450" height="196" fill="#e1e9be"/>
    <rect x="7" y="7" width="436" height="182" stroke="#155042" strokeWidth="5" fill={"url(#"+stripes+")"}/>
    <rect x="13" y="13" width="424" height="170" stroke="#155042" strokeWidth="2" fill="none"/>
    <g fill="#174f42" textAnchor="middle" fontFamily="Georgia,serif" fontWeight="bold">
      {[[47,38],[401,38],[47,158],[401,158]].map(([x,y])=><g key={x+y} transform={`translate(${x} ${y})`}>
        {Array.from({length:11},(_,i)=><ellipse key={i} rx="31" ry="18" transform={`rotate(${i*16})`} stroke="#e0deb0" strokeWidth=".8"/>)}
        <text fill="#f3edc8" y="9" fontSize="26">100</text>
      </g>)}
      <text x="225" y="23" fontSize="15" letterSpacing="2">BANCA DEL RESTO</text>
      <text x="76" y="88" fontSize="13">TABACCHI</text>
      <text x="79" y="107" fontSize="15">B 000013 B</text>
      <text x="330" y="52" fontSize="13">BUONO PER FINTA</text>
      <text x="225" y="180" fontSize="15" letterSpacing="2">IN NONNO WE TRUST</text>
      <ellipse cx="187" cy="99" rx="66" ry="76" fill="none" stroke="#174f42" strokeWidth="4"/>
      <ellipse cx="187" cy="99" rx="61" ry="73"/>
    </g>
    <g clipPath={"url(#"+oval+")"}>
      <image href={assetUrl("spr-vecchio")} x="93" y="23" width="188" height="188" style={{filter:"grayscale(1) contrast(1.45) brightness(1.6)"}}/>
      <rect x="121" y="23" width="136" height="150" fill="#47ae83" style={{mixBlendMode:"color"}}/>
      <rect x="120" y="23" width="136" height="149" fill={"url(#"+stripes+")"}/>
    </g>
    <g transform="translate(255 91) rotate(-11)" stroke="#192e72" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M0 10 16-2 10 45M41 3C27-5 12 50 32 45S55-1 41 3ZM68 4C56-8 39 52 59 46S83-1 68 4"/>
      <path d="M79 36Q96 29 92 25T80 36Q76 51 98 39M101 26Q92 62 116 25L113 43 122 39 128 23 125 40Q134 22 141 26M154 27C141 18 133 47 145 45S162 27 151 26"/>
      <path d="M-1 56Q64 48 164 54" strokeWidth="3"/>
    </g>
  </svg>
}

export function Purse({player,onClose}) {
  const {hundreds,coins}=wallet(player.money);
  const entries=coins.map(cashEntry);
  const stacks=bundles(hundreds);
  stacks.forEach((amount,i)=>{
    const at=Math.floor((i+.5)*(coins.length+stacks.length)/stacks.length);
    entries.splice(at,0,{key:"centone"+i,name:amount===1?"Centone di Carmelo":amount+" × €100",
      paper:<span className="centone" data-stack={amount>1}><Centone/></span>,coin:{value:amount*10000},
      desc:amount===1?"Cento euro, parola di Carmelo.":"Mazzetta da €"+fmtMoney(100*amount)+". Parola di Carmelo."});
  });
  return <KWindow label="Portamonete" title={"€"+fmtMoney(player.money)} width={1080} z={99990} onClose={onClose}
    headRight={<KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn>}>
    <LooseTray kind="purse" entries={entries} stamp={hundreds?"CONTANTI":"SPICCIOLI"} empty="Sei al verde. Niente spiccioli.">
      {piece=><PieceInfo entry={piece}/>}
    </LooseTray>
  </KWindow>;
}
