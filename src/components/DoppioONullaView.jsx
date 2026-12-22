import { useState, useEffect, useRef, useCallback } from "react";
import { KBtn, KScreen } from "./kit/Kit.jsx";

// ─── DOPPIO O NULLA COMPONENT ──────────────────────────────────
// winChance: 50% di base, 65% con la reliquia Dado Truccato.
export function DoppioONullaView({ prize, winChance = 0.5, onDecline, onResult }) {
  const [revealed, setRevealed] = useState(false);
  const [won, setWon] = useState(null);
  const [scratching, setScratching] = useState(false);
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const isDrawing = useRef(false);

  // Esito deciso al montaggio
  const outcomeRef = useRef(Math.random() < winChance);
  const oddsPct = Math.round(winChance * 100);

  // Setup canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctxRef.current = ctx;
    // Fill with silver scratch layer
    // Argento a retino 2×2 (come le caselle dei grattini), niente grigio piatto
    for (let y = 0; y < canvas.height; y += 2) for (let x = 0; x < canvas.width; x += 2) {
      ctx.fillStyle = (x + y) % 4 === 0 ? "#b9bec4" : "#c9ced3";
      ctx.fillRect(x, y, 2, 2);
    }
    // Add "GRATTA QUI" text
    ctx.fillStyle = "#6c7278";
    ctx.font = "16px Tiny5";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("GRATTA QUI", canvas.width / 2, canvas.height / 2);
  }, []);

  const checkReveal = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = ctxRef.current;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;
    let transparent = 0;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] < 128) transparent++;
    }
    const pct = transparent / (pixels.length / 4);
    if (pct > 0.45) {
      setRevealed(true);
      const w = outcomeRef.current;
      setWon(w);
      // Clear remaining scratch layer
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setTimeout(() => onResult(w), 1400);
    }
  }, [revealed, onResult]);

  const handlePointerDown = (e) => {
    if (revealed) return;
    isDrawing.current = true;
    setScratching(true);
    scratch(e);
  };
  const handlePointerMove = (e) => {
    if (!isDrawing.current || revealed) return;
    scratch(e);
  };
  const handlePointerUp = () => {
    isDrawing.current = false;
    setScratching(false);
    checkReveal();
  };

  const scratch = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX || 0) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY || 0) - rect.top;
    const ctx = ctxRef.current;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x * (canvas.width / rect.width), y * (canvas.height / rect.height), 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  };

  return (
    <KScreen width={760} rays>
      <div style={{ textAlign: "center" }}>
        <span className="k-stamp">Doppio o nulla</span>
        <h2 className="k-title" style={{ marginTop: 14 }}>Hai vinto €{prize}. Rischi?</h2>
      </div>
      <section className="k-paper k-drop" style={{ padding: "24px 48px 30px", display: "grid", gridTemplateColumns: "minmax(0,1fr) 320px", gap: 34, alignItems: "center" }}>
        <div style={{ fontSize: 21, lineHeight: 1.28 }}>
          <p style={{ margin: 0 }}>Gratta la casella.</p>
          <p style={{ margin: "10px 0 0", color: "#12634e" }}>{oddsPct}% prendi <b style={{ fontWeight: 400, fontSize: 34 }}>€{prize * 2}</b></p>
          <p style={{ margin: "4px 0 0", color: "#b32917" }}>{100 - oddsPct}% perdi <b style={{ fontWeight: 400, fontSize: 34 }}>tutto</b></p>
          <p className="k-note" style={{ margin: "12px 0 0", fontSize: 17 }}>Appena la scopri non torni indietro.</p>
        </div>
        <div className={revealed && won ? "k-shine" : undefined} style={{ position: "relative", width: 320, height: 224, overflow: "hidden", background: revealed ? (won ? "#ffcf38" : "#161d38") : "#161d38", boxShadow: "0 0 0 4px #161d38, 0 6px 0 4px #b69d68" }}>
          {revealed && (
            <div role="status" className="k-pop" style={{ position: "absolute", inset: 0, display: "grid", placeContent: "center", justifyItems: "center", gap: 8, color: won ? "#161d38" : "#ff8a73" }}>
              <span style={{ fontSize: 72, lineHeight: 1 }}>{won ? "💰" : "💀"}</span>
              <span style={{ fontSize: 34, lineHeight: 1 }}>{won ? `€${prize * 2}` : "Perso tutto"}</span>
            </div>
          )}
          <canvas ref={canvasRef} width={200} height={140}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", imageRendering: "pixelated", cursor: revealed ? "default" : "crosshair", touchAction: "none" }}
            onMouseDown={handlePointerDown} onMouseMove={handlePointerMove} onMouseUp={handlePointerUp} onMouseLeave={handlePointerUp}
            onTouchStart={handlePointerDown} onTouchMove={handlePointerMove} onTouchEnd={handlePointerUp} />
        </div>
      </section>
      <div style={{ textAlign: "center", minHeight: 62 }}>
        {!scratching && !revealed && <KBtn size="big" onClick={onDecline}>Tieni i €{prize}</KBtn>}
      </div>
    </KScreen>
  );
}
