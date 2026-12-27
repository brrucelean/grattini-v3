import { memo } from "react";
import { TOKENS } from "../../data/tokens.js";
import { hasAsset } from "../../assets/registry.js";
import { Asset } from "../Asset.jsx";

// Conio a 24 unità. Tre piani di metallo e un'unica luce, in alto a sinistra.
// I rilievi occupano circa due terzi del diametro anche nella custodia a 24px.
const brass = ["#ffef9f","#edb538","#9d5319","#522b13"];
const silver = ["#f8f6df","#c0c6ce","#70788e","#353546"];
const copper = ["#ffd19a","#da8042","#9e4024","#502322"];
const ivory = ["#ffffec","#ede1ba","#b19369","#543531"];
const jade = ["#c2ffcd","#5ac892","#197370","#113441"];
const blue = ["#cdfaff","#64cbdc","#28789e","#1a304f"];
const red = ["#ffb998","#f04b38","#a6242c","#481631"];
const purple = ["#ffe1f5","#c68ce2","#72509b","#392651"];
const black = ["#a6b0c2","#47455e","#29273c","#131327"];

// Metallo, taglio del bordo, incisione. Nessuna dipendenza da font o emoji.
const dies = {
  ottone: [brass,"oct", <>
    <circle cx="12" cy="11" r="7" stroke={brass[2]} strokeWidth="1.3" fill="none"/>
    <path fill={brass[0]} d="M12 5l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>
    <path d="M10 9h4v4h-4z"/>
  </>],
  ficheBlu: [["#afd8ff","#367ae4","#1f469c","#142956"],"chip",
    <path fill="#fff3cd" d="M12 5l5 6-5 6-5-6z"/>],
  monetaVicolo: [silver,"reed", <>
    <path d="M5 7h4v3h2v3H9v2H5zm10-2h3v3h1v7h-5v-2h-1V8h2zM11 14h2l3 4H8z"/>
    <path fill="#ffefab" d="M6 9h2v2H6zm10 1h2v2h-2z"/>
  </>],
  bigliaBambino: [blue,"glass", <>
    <path fill="#0b679a" d="M4 13Q11 19 14 4Q20 16 8 19z"/>
    <path fill="#ff733f" d="M5 12Q12 14 14 4Q15 16 6 16z"/>
    <path fill="white" d="M6 7h2V5h4v3H9v2H6zm9 7h2v2h-2z"/>
  </>],
  telefono: [copper,"coin", <>
    <path d="M5 10V8h2V7h10v1h2v5h-5v-3h-4v3H5zM6 15h12v2H6z"/>
    <path fill={copper[0]} d="M6 17h12v1H6z"/>
  </>],
  magnetica: [red,"oct", <>
    <path fill="#fff0cb" d="M6 6h4v7h4V6h4v9h-2v2H8v-2H6z"/>
    <path d="M6 6h4v3H6zm8 0h4v3h-4z"/>
  </>],
  sassolino: [["#e7e2c7","#a2a094","#697070","#323746"],"rough", <>
    <path d="M5 13l4-6 6-1 4 6-3 4-9 1z"/>
    <path fill="#bbb9aa" d="M6 13l4-5 5-1 2 4-4 3H7z"/><path fill="#fff3d4" d="M8 12l2-4h5l-4 4z"/>
  </>],
  dado: [ivory,"nick", <path d="M5 5h4v4H5zm10 0h3v3h-3zm-5 5h4v4h-4zm-5 5h4v3H5zm10 0h4v3h-4z"/>],
  santino: [ivory,"tile", <>
    <circle cx="12" cy="8" r="5" fill="#ecaa25"/>
    <path fill="#214785" d="M6 18v-4h2v-3h2V6h4v5h2v3h2v4z"/>
    <path fill="#fff2cd" d="M10 12h4l-2 5z"/>
    <path fill="white" opacity=".7" d="M5 4h5L4 10V6z"/>
  </>],
  ficheTruccata: [purple,"chip", <>
    <path d="M5 11l4-4h6l4 4-4 4H9z"/><circle fill="#fff1d2" cx="12" cy="11" r="3"/>
    <circle cx="13" cy="11" r="1.8"/>
  </>],
  mezzoCorno: [brass,"coin", <>
    <path fill="#ab1a22" d="M7 6l4 1 1-2 5 3q0 10-11 10 8-5 1-12"/>
    <path fill="#ff5734" d="M9 8l5 1-1 5z"/><path d="M9 5l2-2 5 2-1 2z"/>
  </>],
  denteOro: [brass,"reed", <>
    <path d="M6 7l3-2 3 1 3-1 3 2-1 6-2 5h-2l-1-5-1 5H9l-2-5z"/>
    <path fill="#fff6b0" d="M8 8l4 1 4-1-1 4-3-1-3 1z"/>
  </>],
  autoscontro: [copper,"oct", <>
    <path d="M4 13h2v-3h3V7H7V5h4v5h4v2h3v2h2v2H4z"/><path fill={ivory[0]} d="M6 13h9v1H6zM13 5l4-2-1 3h3l-5 4 1-3z"/>
  </>],
  testaCroce: [silver,"coin", <>
    <path d="M10 5v13H8v-3H6v-3H4l2-4zM14 7h2v3h3v2h-3v4h-2v-4h-2v-2h2z"/>
  </>],
  nero: [black,"chip", <circle cx="12" cy="11" r="5" stroke="#afa3d0" strokeWidth="1.5"/>],
  contraffatto: [jade,"rough", <>
    <path d="M11 4h2v2h4v3H9v1h8v6h-4v2h-2v-2H7v-2h7v-2H7V6h4z"/>
    <path d="M5 17L18 5" stroke="#fff8d8" strokeWidth="2"/>
  </>],
  incollata: [silver,"coin", <>
    <path fill="#b88238" d="M5 9l5-3 5 2 3 5-2 2-1 4h-2v-5l-4 1-1 2H6z"/>
    <path fill="#ffde7d" d="M6 9l5-2 4 2-2 4-6 1z"/>
    <path d="M10 8h4v3h-4z"/>
  </>],
  debito: [red,"oct", <path fill="#fff0c1" d="M5 10h14v4H5z"/>],
  lira99: [silver,"reed", <path d="M6 6h4v4H6zm8 0h4v4h-4zM8 14l3-5m5 5 3-5M8 17h8" stroke="currentColor" strokeWidth="2" fill="none"/>],
  invisibile: [blue,"ghost", <path fill="#edfaff" stroke="#376077" strokeWidth="1.3" d="M6 17V9a6 6 0 0 1 12 0v8l-3-2-3 2-3-2zM9 9v3m6-3v3"/>],
  sorpresina: [copper,"coin", <>
    <path fill="#ffefce" d="M5 10h14v7H5zM8 5h3l1 3 2-3h3v3l-5 2-4-2z"/>
    <path fill="#c8253f" d="M5 10h14v2H5zM11 9h3v8h-3z"/>
  </>],
  ferroStiro: [silver,"tile", <path fillRule="evenodd" d="M4 15l4-5h7V8H9V6h9l2 11H4zm2 0h12v1H6z"/>],
  spumante: [brass,"cap", <>
    <path fill="#175343" d="M6 7l3 3 3-5 3 5 3-3-2 8H8zM8 16h8v2H8z"/>
  </>],
  flipper: [["#ffbfe5","#ea4d8c","#a52968","#48223f"],"oct", <>
    <path d="M5 12l8 3-1 3-8-2zM19 11l-5 3 2 3 4-3z"/>
    <circle cx="10" cy="8" r="4" fill="#fffcec" stroke="#283d67" strokeWidth="1.4"/>
  </>],
  madreperla: [["#ffffff","#efdaf7","#9c9bba","#584363"],"glass", <>
    <path fill="#8ecfcb" d="M4 12Q14 9 14 3l6 7-11 9z"/>
    <path fill="#fff4c9" d="M6 15L19 6l1 5-10 8z"/>
    <circle cx="12" cy="11" r="5" fill="#fff8fc" stroke="#af85ac" strokeWidth="1.5"/><path fill="#d9bce2" d="M8 12q5 3 8-3-1 10-8 3"/>
  </>],
  prisma: [blue,"oct", <>
    <path fill="#fff5ce" d="M12 4l8 13H4z"/>
    <path fill="#db5191" d="M12 7v9H7z"/><path fill="#4a65cb" d="M12 7l5 9h-5z"/>
  </>],
  pellicola: [copper,"coin", <>
    <circle cx="12" cy="11" r="7"/>
    {[[12,7],[8,10],[16,10],[10,14],[14,14]].map(([x,y])=><circle key={x} cx={x} cy={y} r="1.7" fill="#ffe5ab"/>)}
  </>],
  umore: [blue,"coin", <>
    <path fill="#ff9d59" d="M12 3a8 8 0 0 0 0 16z"/>
    <path d="M7 8h3v3H7zm7 0h3v3h-3zM6 12h2v2h4v2H8v-1H6zm6 0h4v1h2v3h-2v-2h-4z"/>
  </>],
  aura: [purple,"glass", <>
    <circle cx="12" cy="11" r="7" stroke="#fff1ff" strokeWidth="1.5" fill="#7150a2"/>
    <path fill="#a0ffff" d="M12 4l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
  </>],
  retino: [ivory,"tile", Array.from({length:16},(_,i)=>
    <circle key={i} cx={6+(i%4)*4} cy={5+Math.floor(i/4)*4} r={.6+(i%4)*.43}/>)],
  mercurio: [silver,"glass", <>
    <path d="M12 3Q6 10 6 13a6 6 0 0 0 12 0Q18 10 12 3"/>
    <path fill="#94b7da" d="M7 13l5-8 5 8-5 3z"/>
    <path fill="white" d="M8 12l4-5-1 5zm4 4 5-4-2 4z"/>
  </>],
  vhs: [black,"tile", <>
    <path fill="#f3e8cc" d="M4 7h16v7H4z"/><path fill="#fc4f41" d="M6 15h12v2H6z"/>
    <circle cx="8" cy="10.5" r="2.5"/><circle cx="16" cy="10.5" r="2.5"/>
  </>],
  cassa: [["#c4fff9","#4e5381","#262443","#11152c"],"tile", <>
    <rect x="3.3" y="4.3" width="17.4" height="14.6" rx="3.1" fill="#121929" stroke="#9695c2" strokeWidth=".55"/>
    {[6,8,10,12,14,16].map(y=><path key={y} stroke="#3b4467" strokeWidth=".75" strokeDasharray="1 1" d={`M5 ${y}h14`}/>)}
    <circle cx="10.6" cy="11.7" r="5.9" fill="#16182f" stroke="#63f5e1" strokeWidth="1.25"/>
    <path d="M5 13a5.9 5.9 0 0 0 11.25.5" stroke="#b174ff" strokeWidth="1.3" fill="none"/>
    <circle cx="10.6" cy="11.7" r="3.9" fill="#3c3b64" stroke="#090b18"/>
    <circle cx="10.6" cy="11.7" r="2" fill="#131831"/><path d="M8 10l2-1" stroke="#dbceff" strokeWidth=".8"/>
    <path d="M17 7h2m-2 2h2" stroke="#4affce"/><path d="M17 11h2" stroke="#fc588c"/>
    <path d="M8 3h7" stroke="#1b1b38" strokeWidth="1.5" strokeLinecap="round"/>
  </>],
  specchietto: [blue,"coin", <>
    <path d="M13 13l6 5" stroke="#8f4427" strokeWidth="3"/>
    <circle cx="10.5" cy="9.5" r="5.6" fill="#baf4fd" stroke="#764721" strokeWidth="2"/>
    <path fill="white" d="M6 10l5-5h2l-6 7zm3 3 5-5v2l-3 3z"/>
  </>],
};

const silhouettes = {
  oct:"M7 1H17L23 7V15L17 21H7L1 15V7Z",
  rough:"M6 3L15 1 21 5 23 14 17 20 9 21 2 17 1 9Z",
  tile:"M4 1H20L23 4V18L20 21H4L1 18V4Z",
  nick:"M4 1H15L14 5 18 4 19 7 23 6V18L20 21H4L1 18V4Z",
  cap:"M9 1H15L16 3 20 3 20 6 23 8 22 11 23 14 20 16 20 19 16 19 15 21H9L8 19 4 19 4 16 1 14 2 11 1 8 4 6 4 3 8 3Z",
};
const rim = "M8 1H16L20 3 23 8V14L20 19 16 21H8L4 19 1 14V8L4 3Z";
export const Pedina = memo(function Pedina({ id="ottone", size=28 }) {
  const [[hi,mid,lo,ink],cut,mark] = dies[id] || dies.ottone;
  const edge = silhouettes[cut] || rim;
  const name = "Pedina: " + (TOKENS[id]?.name || "Gettone");
  if (hasAsset("pedina-"+id)) return <Asset id={"pedina-"+id} size={size} alt={name}/>;
  const round = !silhouettes[cut];
  return <svg role="img" aria-label={name} width={size} height={size} viewBox="0 0 24 24"
    style={{flexShrink:0,verticalAlign:"middle",color:ink,opacity:cut === "ghost" ? .62 : 1}}>
    <g stroke="#19162b" strokeWidth="1.45" strokeLinejoin="round">
      <path d={edge} transform="translate(0 2)" fill={lo}/>
      <path d={edge} fill={mid}/>
    </g>
    {cut==="chip" && <circle cx="12" cy="11" r="8.7" stroke="#fff1d2" strokeWidth="3.3" strokeDasharray="3.4 3.43" fill="none"/>}
    {cut==="reed" && <circle cx="12" cy="11" r="9" stroke={ink} strokeWidth="1.5" strokeDasharray="1 1.35" fill="none"/>}
    {round && cut!=="glass" && <circle cx="12" cy="11" r="7.6" stroke={lo} strokeWidth="1" fill={mid}/>}
    <path d={round ? "M3 10Q4 3 13 3" : cut==="tile" || cut==="nick" ? "M3 14V5L5 3H12" : "M3 11V8L8 3H14"}
      fill="none" stroke={hi} strokeWidth="1.7"/>
    <path d={round ? "M21 12Q19 19 12 19" : "M20 14L15 19H9"} fill="none" stroke={lo} strokeWidth="1.5"/>
    <g fill={ink}>{mark}</g>
  </svg>;
});
