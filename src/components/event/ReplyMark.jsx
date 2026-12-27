import {TicketMark} from "../TicketMark.jsx";
import {assetUrl} from "../../assets/registry.js";

// Le merci usano la stessa illustrazione che ritrovi nello zaino.
const goods={
  buyHerb:"erba",buyGuantoBoss:"guantoBoss",barattoGuantoBoss:"guantoBoss",
  useCappello:"cappelloSbirro",cappelloVsLadro:"cappelloSbirro",silentBypass:"plettro",
};
const signs={
  refuse:<path d="M7 39V19q2-6 7 0V9q3-6 6 0v9V5q3-6 6 0v13V9q3-6 6 0v16l4-5q6-3 5 3l-9 13-6 4H12zM14 19v4m4 6 6 5m0-5-6 5"/>,
  club:<path d="M4 35l12-12 5 5L9 40zM17 21 32 4l5-1 4 5-2 4-17 15zM12 19l13 13M5 8l5 4M16 3l1 7M35 32l5 4"/>,
  duel:<><path d="M5 5l7 2 23 25-4 4L6 12zM26 36l11-11m-5 8 7 6M37 39l3-3"/><path d="M26 16l7-9 7-2-1 7-9 9M6 38l11-12m-9-1 11 11"/><path fill="currentColor" d="M20 3l2 5 2-5"/></>,
  run:<><circle cx="29" cy="8" r="4" fill="currentColor"/><path d="M8 21l8-8 9 2 5 8 9-5M24 16l-7 11 10 5-4 10M15 25l-4 8H3M3 9h8M2 25h5"/></>,
  bag:<><path d="M17 10V6h11v4M10 37V19q0-9 12-9t12 9v18l-3 3H13zM10 22H6v12h4m24-12h4v12h-4"/><path d="M15 24h14v11H15zM16 17h12m-9 7v4"/></>,
  exit:<path d="M21 7H7v30h14M16 22h23M29 12l10 10-10 10"/>,
  vip:<g transform="rotate(-13 22 22)"><rect x="3" y="9" width="38" height="26" rx="3"/><path d="M4 16h36M9 29h7m4 0h3"/><path fill="currentColor" d="M32 20l2 4 3 1-3 1-2 4-2-4-3-1 3-1z"/></g>,
  ticket:<g transform="rotate(-17 22 22)"><path d="M3 10h38v9q-7 3 0 6v9H3v-9q7-3 0-6zM30 11v3m0 6v4m0 6v3"/><path fill="currentColor" d="M18 15l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>,
  nail:<g transform="rotate(19 22 22)"><path d="M11 40V15a11 11 0 0 1 22 0v25M16 32h12"/><path d="M15 18v-5q7-11 14 0v5q-7 5-14 0zM20 25h5"/></g>,
  tea:<path d="M5 19h27v6q0 11-13 11T5 25zM32 21h7q4 8-8 9M6 40h29M14 13q-4-3 0-9m8 9q-4-3 0-9"/>,
  coin:<><ellipse cx="22" cy="22" rx="16" ry="18"/><ellipse cx="22" cy="22" rx="11" ry="13"/><path fill="currentColor" d="M22 15l4 7-4 7-4-7z"/></>,
  eye:<><path d="M2 22q20-25 40 0-20 25-40 0zM22 2v4M7 6l3 4m27-4-3 4M22 38v4"/><circle cx="22" cy="22" r="6" fill="currentColor"/></>,
};
function signFor({action:a,cost}){
  if(a==="leave"||a==="streamerSkip")return "exit";
  if(a==="defyPoliziotto")return "refuse";
  if(a==="manganellata")return "club";
  if(a==="fight")return "duel";
  if(/flee|fintotonto/.test(a))return "run";
  if(/giveItem|openBag/.test(a))return "bag";
  if(a==="elemosinaVIP")return "vip";
  if(/streamerGift|bambino|bigliett|Bigliett|buyContra|buyFalso/.test(a))return "ticket";
  if(/^(teOro|teVerde|teDrago)/.test(a))return "tea";
  if(/implant|macellaio|anziana|Nail|unghia/.test(a))return "nail";
  return cost?"coin":"eye";
}
export function ReplyMark({choice}){
  if(choice.action==="bambinoAlbum")return <img alt="" src={assetUrl("collection-album")} draggable={false}/>;
  if(choice.ticket)return <TicketMark id={choice.ticket}/>;
  const key=choice.action.match(/^(?:stall|buyGrat|implant)_(.+)$/)?.[1]||goods[choice.action];
  const src=key&&assetUrl("item-"+key);
  return src?<img alt="" src={src} draggable={false}/>:
    <svg viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden>{signs[signFor(choice)]}</svg>;
}
