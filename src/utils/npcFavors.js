import { GRATTATORE_DEFS, makeGrattatore } from "../data/items.js";
import { addFortune } from "./fortune.js";

// Un solo favore per storia e partita. Il talloncino non occupa lo zaino.
// Valore assente = mai ottenuto, false = speso in uno dei due incontri.
export const favorNames={lira:"Mezza lira",scontrino:"Scontrino",cero:"Cero blu",verbale:"Verbale"};
const hints = {
  lira:"Mezza lira per il Bambino o il Mendicante.",
  scontrino:"Scontrino per la Guantaia o il Ladro.",
  cero:"Cero blu per l’Anziana o lo Stregone.",
  verbale:"Verbale per lo Streamer o lo Spacciatore.",
};
export function favorHint(player,key) {
  return player.npcFavors?.[key] === undefined ? hints[key] : "";
}
export function keepFavor(player,key,value) {
  if (!favorHint(player,key)) return player;
  return {...player,npcFavors:{...player.npcFavors,[key]:value}};
}

function toolCopy(p,id) {
  return {...p,grattatori:[...p.grattatori,makeGrattatore(id)]};
}

// La scelta speciale si aggiunge a quelle del personaggio. Si può conservare
// il favore scegliendo un'altra azione. Non si aggiungono passaggi al dialogo.
export function favorOffer(player,node) {
  if (!node || node.secret || !player.npcFavors) return null;
  const {scontrino,cero,verbale}=player.npcFavors;
  const tool=scontrino && GRATTATORE_DEFS[scontrino];
  const offer=(key,text,label,hint,apply)=>({
    key,text,choice:{action:"favor_"+node.type,label,hint,tag:"Favore"},apply,
  });
  switch(node.type) {
    case "bambino":
      if(!player.npcFavors.lira) break;
      return offer("lira",
        "La mia è la metà col pesce. Tu hai quella con la coda! Facciamo cambio?",
        "Completa la sua collezione",
        "Una Moneta d’Oro per un premio ×4. Rinunci agli attrezzi del Mendicante.",
        p=>toolCopy(p,"moneta_oro"));
    case "mendicante":
      if(!player.npcFavors.lira) break;
      return offer("lira",
        "Mezza lira? L’altra metà l’ho già venduta a un ragazzino. Ti do quel che resta nel cassetto.",
        "Prendi il contenuto del cassetto",
        "Un Bullone e una Chiave d’Ottone. Il Bambino resterà con mezza moneta.",
        p=>toolCopy(toolCopy(p,"bullone"),"chiaveOttone"));
    case "guantaio":
      if (!tool) break;
      return offer("scontrino",
        "È la firma di mio fratello. Tiene il banco al mercato. A lui faccio sempre due pezzi.",
        "Ritira la seconda copia",
        tool.name+" gratis. La Guantaia tiene lo scontrino, il Ladro non lo vedrà.",
        p=>toolCopy(p,scontrino));
    case "ladro":
      if (!tool || player.cappelloSbirroWorn || player.equippedGrattatore?.silent) break;
      return offer("scontrino",
        "Hai comprato al mercato? Lo scontrino vale una seconda copia. A me basta quella.",
        "Cedi lo scontrino del Mendicante",
        "Passi senza combattere. Tieni lo zaino, rinunci alla copia di "+tool.name+".",
        p=>p);
    case "anziana": {
      if (!cero) break;
      const lost=player.nails.findIndex(n=>n.state==="morta");
      if(lost<0 && player.nails.every(n=>n.implant))break;
      const threat=player.nails.every(n=>["sana","kawaii","piede"].includes(n.state))
        && (player.anzianaVisits||0)<3;
      return offer("cero",
        threat ? "Che belle mani. Dammi quel cero blu per mio marito o mi prendo due unghie."
          : "Quel cero blu era per mio marito. Se me lo lasci, ti sistemo le dita.",
        "Accendi il cero per suo marito",
        (lost>=0?"Un’unghia morta torna Sana.": "Niente strappo. +1 Smalto su ogni unghia naturale.")+" Lo Stregone resta al buio.",
        p=>({...p,anzianaVisits:(p.anzianaVisits||0)+1,nails:p.nails.map((n,i)=>
          lost>=0 ? (lost===i ? {...n,state:"sana",scratchCount:0,implant:null,implantUses:0,smalto:0,cremaHP:0} : n)
            : n.implant?n:{...n,smalto:(n.smalto||0)+1}
        )}));
    }
    case "stregone":
      if (!cero) break;
      return offer("cero",
        "Il prete lascia questi ceri ai morti. Vuoi vedere cosa fanno ai vivi?",
        "Brucia il cero del Sacerdote",
        "+2 Fortuna per 5 tappe. Non potrai portarlo all’Anziana.",
        p=>addFortune(p,2,5,"Cero blu"));
    case "streamer":
      if (!verbale) break;
      return offer("verbale",
        "Ti hanno multato per due grattini? Fammi vedere il verbale in camera. La chat ti copre.",
        "Mostra la multa in diretta",
        "Incassi €"+(verbale+10)+" dalla chat. Il verbale non vale più per lo Spacciatore.",
        p=>({...p,money:p.money+verbale+10}));
    case "spacciatore":
      if (!verbale || player.cappelloSbirroWorn) break;
      return offer("verbale",
        player.snitchedOn ? "Spia. Sul verbale c’è il turno della pattuglia. Dammelo e per oggi siamo pari."
          : "Fammi leggere a che ora passa la pattuglia. Ti pago col plettro del chitarrista.",
        "Consegna il verbale",
        "Passi senza scontro e prendi un Plettro. Niente rimborso in diretta.",
        p=>toolCopy(p,"plettro"));
  }
  return null;
}

export function cashFavor(p,node,action) {
  const offer=favorOffer(p,node);
  if (!offer || offer.choice.action!==action) return p;
  return {...offer.apply(p),npcFavors:{...p.npcFavors,[offer.key]:false}};
}
