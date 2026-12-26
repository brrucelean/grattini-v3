import {memo} from "react";

// Smalti a tre passaggi, disegnati sulla stessa matrice 24 x 24 della ricevuta.
export const CATEGORY_ICON={COMBATTIMENTO:"sword",DIFESA:"shield",DENARO:"coin"};
export const SIGNS={
  COMBATTIMENTO:{word:"Attacco",tone:"#a52b1c",ink:"#8a231c",light:"#ff9a79"},
  DIFESA:{word:"Parata",tone:"#234982",ink:"#193e81",light:"#93c9ff"},
  DENARO:{word:"Premio",tone:"#86500e",ink:"#73450a",light:"#ffda78"},
};
const punches=<>
  <path fill="#f66b36" d="M1 3h4v2h3l3-5 3 6 8-4-3 7 5 2-5 3 3 7-7-3-3 6-3-7-8 3 4-7-5-2 5-2Z"/>
  <path fill="#311522" d="M3 9h2V6h3V4h5v1h4v1h4v8h-2v3h-2v4H7v-4H5v-2H3Z"/>
  <path fill="#ffc687" d="M5 10h3v3h2v-2h6v2h-4v2h-2v1H7v-2H5ZM7 7h2v4H7Zm3-1h2v4h-2Zm3 1h2v3h-2Zm3 1h3v4h-2V9h-1Z"/>
  <path fill="#f5814a" d="M12 14h5v2h-2v1h-4v-1h1ZM9 18h6v2H9Z"/>
  <path fill="#fff5c3" d="M10 6h2v2h-2Zm-3 1h2v2H7Zm6 0h2v2h-2Zm-2 4h4v1h-4Z"/>
</>;
const guard=<>
  <path fill="#0a183b" d="M1 5h4V3h4V1h6v2h4v2h4v7h-2v4h-2v2h-2v2h-3v3h-4v-3H7v-2H5v-2H3v-4H1Z"/>
  <path fill="#bce8ff" d="M3 6h4V4h3V3h4v1h3v2h4v6h-2v3h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-3H3Z"/>
  <path fill="#3869be" d="M5 8h3V6h3V5h2v1h3v2h3v3h-2v3h-2v2h-2v2h-2v-2H9v-2H7v-3H5Z"/>
  <path fill="#173568" d="M12 5h1v1h3v2h3v3h-2v3h-2v2h-2v2h-1Z"/>
  <path fill="#fff7c0" d="M6 9h3v1h2V7h2v3h2V9h3v2h-2v1h-2v2h-1v2h-2v-2h-1v-2H8v-1H6Z"/>
  <path fill="#fff" d="M18 0h2v3h3v2h-3v3h-2V5h-3V3h3Z"/>
</>;
const award=<>
  <path fill="#421f1a" d="M7 2h10v2h3v3h2v8h-2v3h-3v3H7v-2H4v-3H2V7h2V4h3Z"/>
  <path fill="#e17b14" d="M5 7h14v1h1v7h-2v2h-2v2H8v-2H6v-2H4V8h1Z"/>
  <path fill="#fff5ae" d="M8 3h8v2h2v2h2v6h-2v2h-2v2H8v-2H6v-2H4V7h2V5h2Z"/>
  <path fill="#ac5014" d="M9 5h6v2h2v6h-2v2H9v-2H7V7h2Z"/>
  <path fill="#ffc63b" d="m12 4 2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4Z"/>
  <path fill="#fff8d2" d="M2 0h2v3h3v2H4v3H2V5H0V3h2Zm17 15h2v3h3v2h-3v3h-2v-3h-3v-2h3Z"/>
</>;
export const PixelIcon=memo(function PixelIcon({kind="sword",size=24,dim,style}){
  return <svg viewBox="0 0 24 24" width={size} height={size} shapeRendering="crispEdges" aria-hidden
    style={{display:"block",flexShrink:0,opacity:dim?.55:1,...style}}>
    {kind==="shield"?guard:kind==="coin"?award:punches}
  </svg>;
});
export function Sign({category,size=26}){
  const k=SIGNS[category]||SIGNS.DENARO;
  return <span className="duel-sign" style={{"--sign":k.ink,"--bright":k.light}}>
    <PixelIcon kind={CATEGORY_ICON[category]} size={size}/>{k.word}
  </span>;
}
