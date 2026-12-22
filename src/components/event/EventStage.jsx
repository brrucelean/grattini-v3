import { useEffect } from "react";
import { normalizePortrait } from "../../utils/nail.js";
import { assetUrl, hasAsset } from "../../assets/registry.js";
import { Typed } from "../kit/Kit.jsx";
import { StagePortrait } from "../desk/StagePortrait.jsx";

// ─── IL DIALOGO — evento / NPC ───────────────────────────────────
// Chi parla sta su carta perforata: figurina, nome, battuta scritta a
// macchina (clic per saltare). Sotto, le risposte come talloncini numerati:
// a sinistra il tasto (1–9), al centro cosa fai, a destra cosa ti costa.
// Solo presentazione: scelte, condizioni e azioni arrivano da EventView.

const RED = "#b32917";

function tagColor(cat) {
  if (cat.danger >= 2) return "#c42f1f";
  if (["Evento", "Segreto"].includes(cat.label)) return "#824081";
  if (cat.danger === 1) return "#a8521a";
  return "#12634e";
}

export function EventStage({ node, ev, cat, bigArt, blink, typedText, fullText, typingDone, onSkip, choices, onChoice }) {
  const tag = tagColor(cat);
  const many = choices.length > 4;
  const spriteId = hasAsset(`spr-${node.type}`) && !node.secret ? `spr-${node.type}` : null;
  const secretScene = node.secret ? assetUrl("scene-retrobottega") : null;

  // Tasti 1–9: scegli senza mouse (solo quando la battuta è finita).
  useEffect(() => {
    if (!typingDone) return undefined;
    const onKey = (e) => {
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > choices.length) return;
      const ch = choices[n - 1];
      if (ch && !ch.isDisabled) { e.preventDefault(); onChoice(ch.action); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [typingDone, choices, onChoice]);

  const art = !spriteId && bigArt
    ? normalizePortrait(bigArt).map((line, i) => (blink && (i === 4 || i === 5) ? line.replace(/[•◕⊕∞☠><=;.]/g, "─") : line))
    : null;

  return (
    <div className="k-felt" style={secretScene
      ? { background: `linear-gradient(#0b232688, #0b2326e8), url(${secretScene}) center / cover no-repeat` } : undefined}>
      <div className="k-column" style={{ "--w": "980px", gap: 26 }}>
        <article className="k-paper k-talk k-drop" aria-label={ev.title} onClick={onSkip}
          style={{ cursor: typingDone ? "default" : "pointer" }}>
          <StagePortrait spriteId={spriteId} accent={tag} icon={node.secret ? "🔮" : cat.icon} art={art} size={many ? 168 : 200} />
          <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
            <div className="k-spread" style={{ borderBottom: "2px dashed #98865f", paddingBottom: 12 }}>
              <h2>{ev.title}</h2>
              <span className="k-stamp" style={{ "--tone": tag }}
                aria-label={cat.danger ? `${cat.label}, pericolo ${cat.danger} su 3` : cat.label}>
                {cat.label}{cat.danger > 0 ? " " + "▲".repeat(cat.danger) : ""}
              </span>
            </div>
            <p className="k-line"><Typed shown={typedText} text={fullText ?? typedText} /></p>
            <span className="k-note" style={{ visibility: typingDone ? "hidden" : "visible" }}>clic per saltare →</span>
          </div>
        </article>

        <section aria-label="Cosa fai?" className={`k-choices${many ? " is-many" : ""}`}
          style={{ width: many ? "100%" : "min(100%, 860px)", margin: "0 auto", minHeight: many ? Math.ceil(choices.length / 2) * 91 : choices.length * 80 }}>
          {typingDone && choices.map((ch, i) => {
            const off = ch.isDisabled;
            return (
              <div key={ch.action} className="k-deal" style={{ "--i": i }}>
                <button type="button" className="k-choice k-tilt" data-tilt="" data-audio="card" aria-disabled={off || undefined}
                  style={{ "--deg": 2.5, "--tone": ch.risk ? RED : undefined }}
                  onClick={() => { if (!off) onChoice(ch.action); }}>
                  <span className="n">{i + 1}</span>
                  <span className="t">{ch.label}{(off ? ch.disabledNote : ch.hint) && <small>{off ? ch.disabledNote : ch.hint}</small>}</span>
                  <span className="c">{ch.cost || ch.tag}</span>
                </button>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
