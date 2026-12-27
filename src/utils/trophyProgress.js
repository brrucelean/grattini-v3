import { isPractice, getStored, setStored, getStoredNumber, STORAGE_KEYS } from "./storage.js";

export const goals = {rico:500,paperone:1000,gambler:5,dreamer:3,scratcher:50,surgeon:3};

export function advanceTrophies(progress, event, value) {
  switch(event){
    case "room": {
      const rooms=progress.rooms||[];
      if(rooms.includes(value)||rooms.length>=goals.dreamer) return progress;
      return {...progress,rooms:rooms.concat(value)};
    }
    case "cash":
      return value>(progress.cash||0) && (progress.cash||0)<goals.paperone
        ? {...progress,cash:Math.min(value,goals.paperone)} : progress;
    case "slot":
      return (progress.slot||0)<goals.gambler ? {...progress,slot:(progress.slot||0)+1} : progress;
    case "implants":
      return value>(progress.implants||0) && (progress.implants||0)<goals.surgeon
        ? {...progress,implants:Math.min(value,goals.surgeon)} : progress;
    default: return progress;
  }
}

export function trophyCounts(progress,scratched=0){
  return {rico:progress.cash||0,paperone:progress.cash||0,gambler:progress.slot||0,
    dreamer:progress.rooms?.length||0,scratcher:scratched,surgeon:progress.implants||0};
}

export const trophyProgress=()=>getStored(STORAGE_KEYS.trophyProgress,{});
export const currentCounts=()=>trophyCounts(trophyProgress(),getStoredNumber(STORAGE_KEYS.totalScratches,0));

export function recordMilestone(event,value,unlock) {
  if(isPractice())return;
  const prior=trophyProgress();
  const next=advanceTrophies(prior,event,value);
  if(next===prior)return;
  setStored(STORAGE_KEYS.trophyProgress,next);
  const old=trophyCounts(prior), counts=trophyCounts(next);
  for(const [id,target] of Object.entries(goals)){
    if(old[id]<target && counts[id]>=target)unlock(id);
  }
}
