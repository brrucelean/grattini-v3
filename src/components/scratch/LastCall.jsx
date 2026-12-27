import {useEffect} from "react";
import {PrintMark} from "../PrintMark.jsx";
import {AudioEngine} from "../../audio.js";


export function LastCall({chances,remaining,paused,tourist}){
  const final=remaining===1;
  const targets=chances.targets;
  useEffect(()=>{
    if(paused||!targets.length)return;
    const timers=(final?[0,740,1370,1910]:[0]).map((t,i)=>setTimeout(()=>{
      if(!document.hidden&&!document.querySelector('[aria-modal="true"]'))AudioEngine.lastKnock(i);
    },t));
    return ()=>timers.forEach(clearTimeout);
  },[remaining,paused,final,targets.length]);
  const third=!!(tourist && chances.hasJoker && targets.length);
  return <div className="last-call" data-final={final} data-third={third} role="status">
    <strong>{final?"Ultima grattata":remaining+" caselle rimaste"}
      {third&&<small>2 uguali + jolly · cerca il terzo</small>}
    </strong>
    {targets.length>0&&<div>{third?"":targets.length===1?"Ti serve":"Ne basta uno"}
      {targets.map(s=><i key={s}><PrintMark symbol={s} size={22}/></i>)}
    </div>}
  </div>;
}
