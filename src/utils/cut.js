// Un solo tagliando per il prossimo boss. Si consuma prima della prima grattata
// di un turno, senza ritirare le carte né modificare bottino o scudi.
export const CUT_MIN = 5;
export const CUT_HINT = "Finisci un biglietto pagato almeno €5, anche perdente. Una volta al prossimo boss puoi spostare la sua prima mossa in fondo.";
export function earnsCut(player,card,{intro,abandoned}={}){
  return !player?.bossCut && !intro && !abandoned && !card?.isContrabbando &&
    !card?.bluffCard && card?.paid>=CUT_MIN;
}
export function cutPlan(plan){
  return plan.length>1 ? [...plan.slice(1),plan[0]] : plan;
}
