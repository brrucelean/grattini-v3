import {useEffect} from "react";
import {PrintMark} from "../PrintMark.jsx";
import {AudioEngine} from "../../audio.js";


export function LastCall({chances,remaining,paused}){
  const final=remaining===1;
  const targets=chances.targets;
  useEffect(()=>{
    if(paused||!targets.length)return;
    const timers=(final?[0,740,1370,1910]:[0]).map((t,i)=>setTimeout(()=>{
      if(!document.hidden&&!document.querySelector('[aria-modal="true"]'))AudioEngine.lastKnock(i);
    },t));
    return ()=>timers.forEach(clearTimeout);
  },[remaining,paused,final,targets.length]);
  return <div className="last-call" data-final={final} role="status">
    <strong>{final?"Ultima grattata":remaining+" caselle rimaste"}</strong>
    {targets.length>0&&<div>{targets.length===1?"Ti serve":targets.length>3?"":"Ne basta uno"}
      {targets.map(s=><i key={s}><PrintMark symbol={s} size={22}/></i>)}
    </div>}
  </div>;
}
