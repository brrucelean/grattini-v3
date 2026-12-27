import { isDamagedNail } from "../utils/nail.js";
import { LocandaDesk } from "./locanda/LocandaDesk.jsx";
import { locandaRoom } from "../utils/tokens.js";

const BASE_ROOMS = [
  { name:"Sottoscala", cost:0, heals:0, isFloor:true, color:"#a7bacc",
    quote:"I gradini scricchiolano. Se smettono, apri gli occhi." },
  { name:"Bettola", cost:6, heals:1, risk:"ladri", color:"#ff996e",
    quote:"La porta si chiude. È la serratura che non va." },
  { name:"Vista mare", cost:22, heals:2, color:"#70caff",
    quote:"Se senti le onde, va tutto bene. Qui il mare non c’è." },
  { name:"Suite", cost:110, heals:5, color:"#cc99ff",
    quote:"Il lampadario dondola da martedì. Non chiedermi quale." },
  { name:"Kawaii", cost:175, heals:5, kawaii:true, color:"#ff8fc2",
    quote:"Le unghie le facciamo nel sonno. Anche quelle che non hai più." },
];

export function LocandaView({ player, onRest, onLeave }) {
  // Il gettone cambia le stanze a pagamento (Moneta del Vicolo +€5, Debito,
  // Umore −20% se soffri, Sassolino 1 unghia in meno): prezzo e cure mostrati
  // sono quelli che handleRest applica, perché viaggiano dentro `room`.
  const pain = player.nails.filter(n => n.state==="morta" || isDamagedNail(n)).length / player.nails.length;
  const rooms = player.tokens ? BASE_ROOMS.map(r => locandaRoom(player.tokens, r, { pain })) : BASE_ROOMS;

  return <LocandaDesk rooms={rooms} player={player} onRest={onRest} onLeave={onLeave} />;
}
