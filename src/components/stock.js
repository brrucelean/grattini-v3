import { CARD_TYPES } from "../data/cards.js";

// La lastra dipende dalla serie, mai dal prezzo dopo lo sconto al banco.
// Primo colore per le ombre, secondo per la luce radente.
const plates = {
  fortunaFlash: ["cotone","#12205a","#df3274"],
  setteEMezzo: ["quadri","#70102f","#ff7b99"],
  portaFortuna:["lune","#351175","#c59dff"],
  fintoMilionario:["filigrana","#0d3066","#75bcff"],
  puzzle:["intarsio","#5b135a","#f087de"],
  labirinto:["greca","#171e61","#908aff"],
  ruota:["rulli","#4f174b","#ff89c5"],
  boccaDrago:["scaglie","#5e092e","#ff7982"],
  miliardario:["diamanti","#151678","#86c9ff"],
  tredici:["roulette","#4c0c50","#ff7bc4"],
  maledetto:["eclissi","#290e44","#fc64a4"],
  grattaCombina:["reticolo","#4e1363","#ae93ff"],
  mappaTesor0:["isole","#142962","#92baff"],
  doppioOnulla:["fulmini","#650f4f","#ff8a93"],
  mahjong:["caveau","#122660","#819aff"],
  jackpotMix:["circuito","#182955","#ff9893"],
  turistaPerSempre:["cosmo","#261169","#e689fe"],
};
const prices = new Map(CARD_TYPES.map(c=>[c.id,c.cost]));
export function stock(card){
  const [cut,ink,light]=plates[card.id]||plates.fintoMilionario;
  const price=prices.get(card.id)??card.cost;
  return {cut,ink,light,grade:price>=20?"prisma":cut==="cotone"?"carta":"satin"};
}

// Trame dei cliché come maschere di luce, una sola risorsa per motivo.
const grid=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join("");
const rings=(x,y,n,step)=>grid(n,i=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i+1)*step+'"/>');
const star="M0 -10 Q1 -1 7 0 Q1 1 0 10 Q-1 1 -7 0 Q-1 -1 0 -10Z";
const svg=body=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" fill="none" stroke="white" stroke-width="1.25">'+body+'</svg>')+'")';
const path=d=>'<path d="'+d+'"/>';
const diamond="M24 2L41 24 24 46 7 24Z";
const sparks=grid(65,i=>{
  const x=(i*53+i*i*3)%96,y=(i*37+7)%96;
  return i%11===0?'<path fill="white" stroke="none" transform="translate('+x+' '+y+') scale(.68)" d="'+star+'"/>':
    '<circle fill="white" stroke="none" cx="'+x+'" cy="'+y+'" r="'+(i%4*.52+.38)+'"/>';
});
const motifs={
  cosmo:sparks+grid(26,i=>'<circle cx="'+(48+1.4*i*Math.cos(i*.32)).toFixed(1)+'" cy="'+(48+1.4*i*Math.sin(i*.32)).toFixed(1)+'" r=".8"/>'),
  scaglie:grid(6,i=>path('M-16 '+i*16+'q24 36 48 0t48 0t48 0M-16 '+(i*16+4)+'q24 36 48 0t48 0t48 0')),
  diamanti:'<path fill="white" stroke="none" d="M0 0L42 9 23 43Z M0 4L20 46 0 78Z M49 11L93 1 62 49Z M96 2L72 43 96 66Z M25 48L64 54 46 88Z M52 96L69 56 94 94Z M0 96L19 58 38 96Z"/>'+path('M1 0L44 8 64 50 22 46 46 94 0 82M96 68L66 52 96 1'),
  eclissi:rings(48,48,10,3.8)+path("M0 48Q48 -13 96 48Q48 109 0 48ZM48 5V91M0 48H96")+'<path fill="white" transform="translate(48 48) scale(1.7)" d="'+star+'"/>',
  circuito:path("M0 4H59L87 32V80L71 96M0 12H56L79 35V77L60 96M0 20H51L70 39V76M0 36H24L54 66V96M0 44H20L46 70V96M0 52H12L36 76V96M0 66H9L26 83V96")+'<circle cx="70" cy="79" r="3"/><circle cx="50" cy="35" r="4"/>',
  caveau:rings(48,48,4,10)+grid(48,i=>'<path transform="rotate('+i*7.5+' 48 48)" d="M48 2V'+(i%4?8:18)+'"/>'),
  roulette:grid(16,i=>'<path transform="rotate('+i*22.5+' 48 48)" d="M48 2V23L56 24L61 4Z" fill="'+(i%2?"none":"white")+'"/>')+rings(48,48,3,7),
  reticolo:grid(8,i=>path("M"+i*12+" 0l96 96m-192 -96l96 96m0 -96l-96 96m192 -96l-96 96")),
  fulmini:grid(4,i=>path("M"+(i*24+12)+" 0l-18 50h14l-11 46 23 -56h-14Z")),
  isole:grid(12,i=>path("M-12 "+i*8+"q20 -14 48 0t48 0t48 0")),
  greca:path("M0 2H94V94H2V10H86V86H10V18H78V78H18V26H70V70H26V34H62V62H34V42H54V54H42V50"),
  filigrana:grid(12,i=>'<ellipse transform="rotate('+i*15+' 48 48)" cx="48" cy="48" rx="45" ry="17"/>'),
  quadri:grid(4,i=>'<path transform="translate('+i%2*48+' '+Math.floor(i/2)*48+')" d="'+diamond+'"/>'),
  lune:path("M41 11A40 40 0 1 0 85 61A34 34 0 0 1 41 11Z")+'<path transform="translate(62 32) scale(1.7)" fill="white" d="'+star+'"/>',
  intarsio:path("M0 48H32C8 18 88 18 64 48H96M48 0V15M48 30V65C17 43 17 95 48 78V96"),
  rulli:rings(48,48,3,10)+path("M0 48H17M79 48H96M48 0V17M48 79V96"),
};
export const dies=Object.fromEntries(Object.entries(motifs).map(([k,v])=>[k,svg(v)]));
