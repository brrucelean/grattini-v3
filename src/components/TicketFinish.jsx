import {FullPrint} from "./FullPrint.jsx";
import {memo} from 'react';
import {dies,stock} from './stock.js';

// Separare l'inchiostro, il disegno metallizzato e il laminato consente
// alle singole parti di prendere luce da direzioni diverse.
export const TicketFinish=memo(function TicketFinish({card}){
  const {cut,ink,light,grade}=stock(card);
  return <span aria-hidden="true" className="press" data-cut={cut} data-grade={grade}
    style={{"--die":dies[cut],"--dye":ink,"--glint":light}}>
    {grade!=="carta" && <><FullPrint cut={cut}/><i className="press-etch"/><i className="press-lens"/></>}
  </span>;
});
