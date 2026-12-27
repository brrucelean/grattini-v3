import {ALL_IMPLANTS_META} from "../../data/items.js";
import {NAIL_INFO} from "../../data/nails.js";
import {isToe} from "../../utils/wear.js";

const implants=Object.fromEntries(ALL_IMPLANTS_META.map(i=>[i.id,i]));
export const wornImplant=n=>n.state!=="morta"&&n.implantUses>0?implants[n.implant]:null;
const finish=n=>n.state==="piede"&&n.kawaiiToe?"kawaii":n.state;
export const nailLabel=n=>wornImplant(n)?.name||NAIL_INFO[finish(n)]?.label;
const enamel={
  piede:"#eba981", plastica:"#40c7d8", ferro:"#617393", oro:"#ffba13", baddie:"#bc1649", neonato:"#ffb5c5",
  marcione:"#788733", sacra:"#fff1b7", kawaii:"#f940a1", polliceVerde:"#169556", unghiaNera:"#231734",
  morta:"#332b47",marcia:"#62384a",
};
function Detail({kind}){
  switch(kind){
    case "piede":return <>
      <path fill="#ffdab0" d="M-4-1v-3l2-1h5l1 2H0L-3 0ZM-4 3l2 1h4l2-1-2 2h-4Z"/>
      <path fill="#fffae5" d="M-3-3h2v1h-2Z"/>
    </>;
    case "plastica":return <>
      <path fill="#9dfbff" d="M-4-3l2-2h5v2l-5 7h-1l-1-2Z"/>
      <path fill="#147aab" d="M4-2v5L2 5h-4ZM-4-1h2v3h-2Z"/>
      <path fill="white" d="M-3-3h2v3h-2ZM1 1h2v1H1Z"/></>;
    case "ferro":return <>
      <path fill="#cedce8" d="M-4-3l2-2h5l1 2-8 5Zm1 7 7-5v2L0 5h-2Z"/>
      <path fill="#172239" d="M-3-3h2v2h-2Zm4 4h2v2H1Z"/>
      <path fill="#fff" d="M-3-3h1v1h-1ZM1 1h1v1H1Z"/></>;
    case "oro":return <>
      <path fill="#a45309" d="M-4-2l5-3h2l-7 6Zm1 6 7-6v5L2 5h-4Z"/>
      <path fill="#fff693" d="M-4-3l2-2h3l-5 4ZM-4 2l8-6v2l-7 6ZM0 5l4-3-2 3Z"/>
      <path fill="#ffe021" d="M-2 4l6-5v2L0 5h-2Z"/></>;
    case "kawaii":return <>
      <path fill="#aa0c62" d="M-4 0h8L1 5h-2Z"/>
      <path fill="#fff5ec" d="M-3-2h2l1 1 1-1h2v2L0 3l-3-3Z"/></>;
    case "sacra":return <path fill="#c17416" d="M-1-4h2v2h2v2H1v4h-2V0h-2v-2h2Z"/>;
    case "baddie":return <path fill="#ffb5bd" d="M-4 0l3-2 1 1 1-1 3 2-3 2h-2ZM-2 0h4L0 1Z" fillRule="evenodd"/>;
    case "neonato":return <path fill="#fff" d="M-3 2h6v2H-3ZM-2-2h1v2h-1ZM1-2h1v2H1Z"/>;
    case "marcione":return <path fill="#253228" d="M-4-2h3v3h-3ZM1-3h2v4H1ZM-2 3h4v2h-4Z"/>;
    case "polliceVerde":return <path fill="#b3ff96" d="M-3 3Q-4-3 3-3Q4 2-3 3L1-1Z"/>;
    case "unghiaNera":return <path fill="#ccafff" d="M0-3L3 0 0 3-3 0Z"/>;
    case "graffiata":return <path fill="#ad3836" d="M3-5L0 0h2l-6 6 3-5h-2L1-5Z"/>;
    case "sanguinante":return <><path fill="#82142e" d="M-4-3l3-3h5V1H2v4h2v8H2V7H0V2h-3v-6ZM-4 5h2v4h-2Z"/>
      <path fill="#f43135" d="M-2-4h5v2H1v5H0V0h-2zM2 7h1v4H2Z"/><path fill="#ffb59d" d="M-1-4h2v1h-2Z"/></>;
    case "marcia":return <path fill="#221935" d="M-4 1v-3h3v-2h3v2h2v5H2V2H0v3h-2V1Z"/>;
    case "morta":return <path stroke="#fff4dd" strokeWidth="1.6" d="m-3-3 6 6m-6 0 6-6"/>;
    default:return null;
  }
}
// Il velo resta sulla falange, sotto il bordo dello smalto e il contorno di selezione.
function Cream({hp}){
  if(!(hp>0))return null;
  const amount=Math.min(3,hp);
  return <g data-cream={hp} transform={`translate(0 11) scale(${.46+amount*.18} ${.64+amount*.12})`}>
    <path fill="#934952" opacity=".8" d="M-5 1l2-2 7-1 1 2-3 3h-5Z"/>
    <path fill="#9fcdda" d="M-5 0l3-1 2-2h1v1h3l1 2-2 2h-6Z"/>
    <path fill="#fff9dd" d="M-5 0l3-2h2l1-1 1 1h2l1 1-3 1-2 1h-3Z"/>
    <path fill="#fff" d="M-3-1l4-2v1l-2 2h-2Z"/>
    {amount===3&&<path fill="#fff8de" d="M3 2h1v1H3ZM-5-3h1v1h-1Z"/>}
  </g>;
}
export function Nail({nail}){
  const kind=wornImplant(nail)?.id||finish(nail);
  const dark=enamel[kind];
  return <g data-nail={kind}>
    <path fill={dark?"#301a2e":"#813d3a"} d="M-5-3l2-3h6l2 3v7L2 6h-5l-2-2Z"/>
    <path fill={dark||"#efaa88"} d="M-4-3l2-2h5l1 2v6L2 5h-4l-2-2Z"/>
    <path fill={dark?"#ffede580":"#ffdfaf"} d="M-4-2v-2l2-1h5l1 3-3-1h-3zm1 2h1v2h-1zm1 4h4v1h-4Z"/>
    <Detail kind={kind}/>
    {["oro","kawaii","sacra","baddie"].includes(kind)&&<path className="nail-glint" fill="#ffffec" d="M2-6h1v2h2v1H3v2H2v-2H0v-1h2Z"/>}
    {kind!=="morta"&&!nail.implant&&nail.smalto>0&&<g data-polish={nail.smalto}>
      <path d="M-4-3l2-2h5l1 2v6L2 5h-4l-2-2Z" fill="#c01654" opacity={kind==="kawaii"?.38:.86}/>
      <path d="M-3 -2 L-2 -4 H2 L0 -3 H-2 V0 H-3Z M1 4 L3 2 V3 L2 4Z" fill="#ffb6ca"/>
    </g>}
    {kind==="kawaii"&&<g data-pearls="">
      {[-3,0,3].map(x=><g key={x} transform={`translate(${x} ${x===0?5:4})`}>
        <path d="M0-1.6 1.55 0 0 1.6-1.55 0Z" fill={x===0?"#fff1ae":"#7ffff2"} stroke="#12394b" strokeWidth=".58"/>
      </g>)}
    </g>}
    {kind!=="morta"&&<Cream hp={nail.cremaHP}/>}
  </g>;
}
export function NailIcon({nail,size}){
  if(isToe(nail))return <svg width={size} height={size} viewBox="-13 -10 26 27" aria-hidden shapeRendering="crispEdges">
    <path d="M-10 12V-3l4-6H6l4 5v16l-2 3H-8Z" stroke="#29172f" fill="#ae5852"/>
    <path d="M-9 12V-3l4-5H5l3 5v15l-2 2H-7Z" fill="#ed9f74"/>
    <path d="M-8 9V-2l3-5H4l2 4v11L2 10H-4Z" fill="#f3b18d"/>
    <path d="M-7 11h10l4-1-3 2h-9Z" fill="#c3795c"/>
    <g transform="scale(1.48 1.05)"><Nail nail={nail}/></g>
  </svg>;
  return <svg width={size} height={size} viewBox={nail.cremaHP>0?"-12 -9 24 24":"-10 -9 20 20"} aria-hidden shapeRendering="crispEdges">
    <path stroke="#241930" fill="#bf695a" d="M-7 16V-2l3-5h7l4 4v19Z"/>
    <path fill="#f2ae8b" d="M-6 16V-2l3-4h6l2 4v18Z"/>
    <Nail nail={nail}/>
  </svg>;
}
