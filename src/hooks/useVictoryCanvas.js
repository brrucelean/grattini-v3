import { useState, useRef, useCallback, useEffect } from "react";
import { AudioEngine } from "../audio.js";

export function useVictoryCanvas({ screen }) {
  const [victoryRevealed, setVictoryRevealed] = useState(false);
  const victoryCanvasRef = useRef(null);
  const previous = useRef(null);

  useEffect(() => {
    if (screen !== "victory" || victoryRevealed) return;
    const canvas = victoryCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.globalCompositeOperation = "source-over";
    // Oro a retino 2×2 (niente sfumature), bordo a gradini
    for (let y = 0; y < canvas.height; y += 2) for (let x = 0; x < canvas.width; x += 2) {
      ctx.fillStyle = (x + y) % 4 === 0 ? "#f2cf44" : "#e0b832";
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.fillStyle = "#fff1a8"; ctx.fillRect(0, 0, canvas.width, 3); ctx.fillRect(0, 0, 3, canvas.height);
    ctx.fillStyle = "#b3801f"; ctx.fillRect(0, canvas.height - 3, canvas.width, 3); ctx.fillRect(canvas.width - 3, 0, 3, canvas.height);
    // Incisione di sicurezza ai lati del campo da grattare.
    ctx.save();
    for(const x of [26,canvas.width-26]){
      ctx.strokeStyle="#8e540a78";
      for(let i=0;i<16;i++){
        ctx.beginPath();
        ctx.ellipse(x,70,37,11,Math.PI*i/16,0,Math.PI*2);
        ctx.stroke();
      }
    }
    ctx.strokeStyle="#fff6ad";
    ctx.setLineDash([6,3]);
    ctx.strokeRect(8.5,8.5,canvas.width-17,canvas.height-17);
    ctx.restore();
    // Il canvas non aspetta i font: la scritta si stampa quando Tiny5 è pronto
    const text = "GRATTA IL TUO DESTINO", font = "30px Tiny5, monospace";
    let live = true;
    document.fonts.load(font, text).catch(() => {}).then(() => {
      if (!live) return;
      // "source-atop": se si è già cominciato a grattare, i buchi restano buchi
      ctx.save();
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "#5c3a0c"; ctx.font = font; ctx.textAlign = "center";
      ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 10);
      ctx.restore();
    });
    return () => { live = false; };
  }, [screen, victoryRevealed]);

  const revealVictory = useCallback(() => {
    previous.current = null;
    setVictoryRevealed(true);
    AudioEngine.bossEntrance();
  }, []);

  const handleVictoryScratch = useCallback(({clientX, clientY}) => {
    if (victoryRevealed) return;
    const canvas = victoryCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * (canvas.width / rect.width);
    const y = (clientY - rect.top)  * (canvas.height / rect.height);
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    // Su touch e sui trackpad veloci i campioni sono distanti. Traccia
    // il segmento intero, senza unire due passate separate.
    ctx.lineCap = "round";
    ctx.lineWidth = 64;
    const from = previous.current || {x,y};
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    previous.current = {x,y};
    AudioEngine.scratch();
    // check % revealed
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transp = 0;
    for (let i = 3; i < data.length; i += 4) { if (data[i] < 128) transp++; }
    if (transp / (canvas.width * canvas.height) > 0.52) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      revealVictory();
    }
  }, [victoryRevealed, revealVictory]);

  const reset = () => { previous.current = null; };
  const victoryInput = {
    tabIndex: 0, role: "button", "aria-label": "Gratta la tessera con spazio o invio",
    onPointerDown(e) {
      if (!e.isPrimary || e.button !== 0) return;
      reset();
      e.currentTarget.setPointerCapture(e.pointerId);
      handleVictoryScratch(e);
    },
    onPointerMove(e) {
      if (e.isPrimary && previous.current && e.currentTarget.hasPointerCapture(e.pointerId)) handleVictoryScratch(e);
    },
    onPointerUp: reset, onPointerCancel: reset, onLostPointerCapture: reset,
    onKeyDown(e) {
      if (!e.repeat && (e.code === "Space" || e.code === "Enter")) {
        e.preventDefault();
        revealVictory();
      }
    },
  };
  return { victoryRevealed, setVictoryRevealed, victoryCanvasRef, victoryInput, revealVictory };
}
