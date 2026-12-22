import { useEffect, useRef, useState } from "react";
import { AudioEngine } from "../../audio.js";
import { rng } from "../../utils/random.js";
import { useReducedMotion } from "../../hooks/useReducedMotion.js";
import { SYMBOLS, stops, spinResult } from "./slotMath.js";

export function useSlot(money, onSlotResult) {
  const reduced = useReducedMotion();
  const [reels, setReels] = useState(Array(3).fill("7️⃣"));
  const [turn,setTurn] = useState(null);
  const [result,setResult] = useState(null);
  const pending = useRef(null);
  const timers = useRef([]);
  const notify = useRef(onSlotResult);
  notify.current = onSlotResult;
  const cost = 4;
  const settle = () => {
    const spin = pending.current;
    pending.current = null;
    if (spin?.prize > 0) notify.current({type:"win",amount:spin.prize,prizeType:spin.type});
    return spin;
  };
  useEffect(()=>()=>{timers.current.forEach(clearTimeout); settle();},[]);
  const start = () => {
    if (pending.current || money < cost) return;
    const spin = spinResult(Array.from({length:3},()=>SYMBOLS[Math.floor(rng()*SYMBOLS.length)]));
    pending.current = spin;
    notify.current({type:"pay",amount:cost});
    AudioEngine.slotStart();
    const times = reduced ? [110,220,330] : stops;
    setTurn({from:reels, to:spin.reels, times, reduced});
    setResult(null);
    const later=(ms,fn)=>timers.current.push(setTimeout(fn,ms));
    timers.current=[];
    if (!reduced) for(let t=75; t<times[2]-70; t+=70) later(t,()=>AudioEngine.slotTick(t/75));
    times.forEach((time,i)=>later(reduced?time:time*.93,()=>AudioEngine.slotStop(i)));
    later(times[2],()=>{
      const outcome=settle();
      if (!outcome) return;
      setReels(outcome.reels);
      setResult(outcome);
      setTurn(null);
      AudioEngine.slotResult(outcome.type);
    });
  };
  return {reels,turn,result,cost,canPay:money>=cost,onSpin:start};
}
