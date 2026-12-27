// I grattatori stanno nello zaino ma non sono merce di scambio per il Ladro.
export function thiefBag({items=[],grattatori=[]}){
  const count=items.length;
  const tools=grattatori.length;
  const button=tools===1 && grattatori[0].id==="bottone";
  return {
    accepts:count>0,
    refusal:count?null:button?"Un Bottone? Con quello ci chiudo la giacca. Fammi vedere le mani.":
      tools?"Solo grattatori? Quelli te li lascio. Vediamo le mani.":
      "Uno zaino vuoto. Allora fammi vedere le mani.",
    reason:tools?"Accetta solo oggetti, niente grattatori.":"Non hai oggetti da cedere.",
    risk:count?"Se ti prende, perdi un oggetto a caso.":tools?"I grattatori restano tuoi anche se ti prende.":"Non hai niente da farti rubare."
  };
}
