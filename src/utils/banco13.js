import {pick,shuffle} from "./random.js";

// Stampa indipendente dalle scelte. Quattro settori uguali, nessun addebito al portafoglio.
const ordinary=[30,50,70], special=[120,140];
const mean=values=>values.reduce((sum,n)=>sum+n,0)/values.length;
export const expectedCredit=chance=>(1-chance)*mean(ordinary)+chance*mean(special);
export function printBanco13(high) {
  const credit=pick(high?special:ordinary);
  const numbers=shuffle([...shuffle(Array.from({length:12},(_,i)=>i+1)).slice(0,3),13]);
  return {credit,numbers,draw:pick(numbers)};
}
export function bancoPayout(ticket,number,amount) {
  if(![0,ticket.credit/2,ticket.credit].includes(amount) || (amount && !ticket.numbers.includes(number)))
    throw new RangeError("Puntata non valida");
  return ticket.credit-amount+(number===ticket.draw?amount*4:0);
}
