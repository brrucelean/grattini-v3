import { nailRank, isDamagedNail } from "../../utils/nail.js";
import { fmtMoney } from "../../utils/money.js";
import { Asset } from "../Asset.jsx";
import { KBtn, KRuling } from "../kit/Kit.jsx";
import { Counter, Key } from "../cast/Quinte.jsx";

// ─── LOCANDA — l'oste e le chiavi delle stanze ───────────────────
// Sul fondo resta il dipinto della locanda (scene-locanda, messo da
// scratchlite). In alto l'oste, sotto cinque cartoncini: ognuno dice cosa
// cura A TE adesso, cosa rischi e quanto costa.

// Cosa fa ciascuna stanza (le regole sono in useNodeHandlers.handleRest).
const ROOM_COPY = {
  "Per Terra":       { effect: "Migliora le rovinate", detail: "Ogni unghia rovinata recupera metà strada. Le morte restano morte.", risk: "1 su 2: ti sveglia un ladro e combatti" },
  "Bettola":         { detail: "Prima le rovinate, poi una morta.", risk: "1 su 4: ti rubano un oggetto" },
  "Camera Media":    { detail: "Prima le rovinate, poi le morte." },
  "Suite":           { detail: "Tornano Sane, anche le morte." },
  "Manicure Kawaii": { effect: "Tutte Kawaii", detail: "Anche le morte. Con un'unghia Kawaii i premi valgono doppio." },
};

// Quante delle TUE unghie cambierebbero dormendo in quella stanza.
function roomPreview(room, nails) {
  const damaged = nails.filter(isDamagedNail).length;
  const dead = nails.filter(n => n.state === "morta").length;
  if (room.isFloor) return damaged;
  if (room.kawaii) return nails.filter(n => n.state === "morta" || nailRank(n.state) < nailRank("kawaii")).length;
  const fixed = Math.min(room.heals, damaged);
  return fixed + Math.min(room.heals - fixed, dead);
}

function RoomCard({ room, player, onRest, index }) {
  const base = ROOM_COPY[room.name] || { effect: room.desc, detail: "" };
  // Unghie curate: dalla stanza vera (il Sassolino ne toglie una), non dal testo.
  const effect = base.effect || `Cura ${room.heals} ${room.heals === 1 ? "unghia" : "unghie"}`;
  const gap = room.cost - player.money;
  const canAfford = room.isFloor || gap <= 0;
  const changes = roomPreview(room, player.nails || []);
  const rare = room.kawaii || room.name === "Suite";

  return (
    <div className="k-deal" style={{ "--i": index, display: "grid" }}>
      <article aria-label={room.name} className={`k-sheet k-tilt k-foil${rare ? " k-shine" : ""}`} data-tilt=""
        style={{ display: "flex", flexDirection: "column", gap: 7, textAlign: "center", padding: "10px 12px 15px", "--i": index,
          background: room.kawaii ? "#ffd3e4" : undefined, filter: canAfford ? undefined : "saturate(.45) brightness(.82)" }}>
        <div className="k-figurine" style={{ padding: 0 }}>
          <div className="k-pic" style={{ position:"relative", height: 96, "--ray": room.kawaii ? "#a34a78" : rare ? "#8a6414" : undefined }}>
            <Asset id={room.img} emoji={room.emoji} size={92} style={{ width: 92, height: 92, objectFit: "contain" }} />
            {!room.isFloor && <Key number={String(index).padStart(2,"0")}/>}
          </div>
        </div>
        <strong style={{ fontSize: 23, lineHeight: 1, fontWeight: 400 }}>{room.name}</strong>
        <span style={{ fontSize: 18, lineHeight: 1.1, color: "#12634e" }}>{effect}</span>
        <span style={{ fontSize: 16, lineHeight: 1.2, textWrap: "pretty" }}>{base.detail}</span>
        <span style={{ marginTop: "auto", paddingTop: 8, borderTop: "2px dashed #98865f", fontSize: 16, lineHeight: 1.15, minHeight: "3.4em", display: "grid", placeItems: "center",
          color: base.risk ? "#b32917" : "#12634e" }}>{base.risk || "Nessun rischio"}</span>
        <span style={{ fontSize: 16, lineHeight: 1.1, minHeight: "2.2em", display: "grid", placeItems: "center" }}>
          {changes > 0 ? `Oggi ti sistema ${changes} ${changes === 1 ? "unghia" : "unghie"}` : "Oggi non ti serve"}
        </span>
        <KBtn data-tool="chiaveOttone" disabled={!canAfford} onClick={() => onRest(room)} style={{ padding: "0 6px", fontSize: 18 }}>
          {!canAfford ? `Mancano €${fmtMoney(gap)}` : room.cost > 0 ? `Dormi · €${room.cost}` : "Dormi gratis"}
        </KBtn>
      </article>
    </div>
  );
}

export function LocandaDesk({ rooms, player, onRest, onLeave }) {
  const nails = player.nails || [];
  const damaged = nails.filter(isDamagedNail).length;
  const dead = nails.filter(n => n.state === "morta").length;
  const status = damaged + dead === 0
    ? "Le tue unghie stanno bene."
    : `Hai ${[damaged && `${damaged} ${damaged === 1 ? "unghia rovinata" : "unghie rovinate"}`, dead && `${dead} ${dead === 1 ? "morta" : "morte"}`].filter(Boolean).join(" e ")}.`;

  return (
    <div className="k-felt" style={{ background: "linear-gradient(#130b1499,#1c1016c9)", padding: "14px 28px" }}>
      <div className="k-column" style={{ "--w": "1180px", gap: 14 }}>
        <Counter id="locanda" label="La locandiera">
          <div className="k-spread">
            <h2>La locandiera</h2>
            <KBtn kind="plain" size="small" onClick={onLeave}>Esci senza dormire →</KBtn>
          </div>
          <p className="k-line">{dead ? "«Una chiave per te. Per le dita che hai perso, una stanza un po’ più cara.»" : "«Firma qui. La chiave me la lasci domattina, le dita te le rimettiamo a posto stanotte.»"}</p>
          <div className="k-note">{status} In tasca hai €{fmtMoney(player.money)}.</div>
        </Counter>
        <KRuling>Scegli una stanza</KRuling>
        <div className="q-rooms" style={{ display: "grid", gridTemplateColumns: `repeat(${rooms.length}, minmax(0,1fr))`, gap: 16 }}>
          {rooms.map((room, i) => <RoomCard key={room.name} room={room} player={player} onRest={onRest} index={i} />)}
        </div>
      </div>
    </div>
  );
}
