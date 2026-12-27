import {useEffect,useRef} from "react";
import {KWindow} from "../kit/Kit.jsx";
import "./toolCase.css";

// La navigazione resta nel cassetto aperto anche dopo un cambio di raccolta.
export function ArchiveWindow({children,...props}) {
  const root=useRef(null);
  useEffect(()=>{
    const prior=document.activeElement?.closest(".tm-stubs button") ||
      document.querySelector(".tm-stubs [aria-expanded=true]");
    const modal=root.current.closest('[role="dialog"]');
    modal.querySelector(".k-btn")?.focus({preventScroll:true});
    const trap=e=>{
      if(e.key!=="Tab")return;
      const all=modal.querySelectorAll('button:not(:disabled),input');
      const first=all[0],last=all[all.length-1];
      if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus()}
      if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus()}
    };
    modal.addEventListener("keydown",trap);
    return ()=>{modal.removeEventListener("keydown",trap);prior?.focus({preventScroll:true})};
  },[]);
  return <KWindow width={1110} {...props}><div ref={root} className="archive97">{children}</div></KWindow>;
}
