import { assetUrl } from "../../assets/registry.js";
import { KBtn, KScreen } from "../kit/Kit.jsx";
import "../modals/modals.css";

// La cella: 8 graffi nel muro, ma solo con tutte le unghie vive in salute.
export function CellDesk({ progress, needed, canEscape, alive, onScratch }) {
  const left = needed - progress;
  return (
    <KScreen width={940} rays>
      <div style={{ textAlign: "center" }}><h2 className="k-title">Sei in cella</h2></div>
      <section className="k-paper ce k-drop">
        <img src={assetUrl("scene-cella")} alt="" />
        <div style={{ display: "grid", gap: 16, fontSize: 21, lineHeight: 1.25 }}>
          <div className="ce-wall" role="img" aria-label={`Mattoni tolti: ${progress} su ${needed}`}>
            {Array.from({ length: needed }, (_, i) => <span key={i} className={i < progress ? "is-out" : ""} />)}
          </div>
          {alive === 0 ? <p style={{ margin: 0, color: "#a8281a" }}>Non hai più unghie. Ha vinto il muro.</p> : <>
            <p style={{ margin: 0 }}>{canEscape
              ? `Il muro cede! ${left === 1 ? "Manca l'ultimo graffio." : `Mancano ${left} graffi.`}`
              : "Con un'unghia rovinata il muro non cede. Curala, oppure continua a grattare finché muore."}</p>
            <p className="k-note" style={{ margin: 0, fontSize: 18 }}>Ogni 3 graffi l'unghia in uso si rovina. Cambiala prima, dalla colonna a sinistra.</p>
            <KBtn kind={canEscape ? "" : "red"} size="big" onClick={onScratch} style={{ justifySelf: "start" }}>Gratta il muro</KBtn>
          </>}
        </div>
      </section>
    </KScreen>
  );
}
