import { useEffect, useState, useRef } from "react";
import { AudioEngine } from "../../audio.js";
import "./kit.css";

// ─── KIT SERIE 97 — i pezzi condivisi da menu, dialoghi e giochi ───
const cx = (...c) => c.filter(Boolean).join(" ");

export function KBtn({ kind = "", size = "", className, children, ...rest }) {
  return (
    <button type="button" {...rest}
      className={cx("k-btn", kind && `is-${kind}`, size && `is-${size}`, className)}>{children}</button>
  );
}

// Schermata piena sul panno verde. `rays`: raggi stampati che girano piano.
export function KScreen({ width = 1000, rays = false, className, style, children, ...rest }) {
  return (
    <div className={cx("k-felt", rays && "k-rays", className)} style={style} {...rest}>
      <div className="k-column" style={{ "--w": `${width}px` }}>{children}</div>
    </div>
  );
}

export function KRuling({ children }) {
  return <div className="k-ruling"><span>{children}</span></div>;
}

// Finestra sopra il gioco: si chiude con Esc o cliccando fuori (se onClose).
export function KWindow({ label, title, width = 560, z, onClose, footer, children, bodyStyle, headRight, bare = false }) {
  useEffect(() => {
    if (!onClose) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="k-veil" role="dialog" aria-modal="true" aria-label={title || label} style={z ? { zIndex: z } : undefined}
      onClick={onClose ? (e) => { if (e.target === e.currentTarget) onClose(); } : undefined}>
      {bare ? children : <div className="k-window k-pop" style={{ "--w": `${width}px` }}>
        {(title || label) && (
          <header>
            <div style={{ flex: 1, minWidth: 0 }}>
              {label && <div className="k-label" style={{ marginBottom: 4 }}>{label}</div>}
              {title && <h2 className="k-title" style={{ fontSize: 34 }}>{title}</h2>}
            </div>
            {headRight}
          </header>
        )}
        <div className="k-body" style={bodyStyle}>{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>}
    </div>
  );
}

// Battuta scritta a macchina, con il ticchettio del personaggio.
export function useTyped(text = "", speed = 22) {
  const timer = useRef();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(text.length); return undefined; }
    setN(0);
    let i = 0;
    const iv = timer.current = setInterval(() => {
      i += 2;
      setN(i);
      if (i % 6 === 0 && text[i] && text[i] !== " ") AudioEngine.dialogueTick?.();
      if (i >= text.length) clearInterval(iv);
    }, speed);
    return () => clearInterval(iv);
  }, [text, speed]);
  return { shown: text.slice(0, n), done: n >= text.length, skip: () => {clearInterval(timer.current);setN(text.length)} };
}

// Il testo intero tiene il posto: la carta non cresce mentre si scrive.
export function Typed({ shown, text, style }) {
  return (
    <span style={{ display: "grid", ...style }}>
      <span aria-hidden="true" style={{ gridArea: "1/1", visibility: "hidden", whiteSpace: "pre-line" }}>{text}</span>
      <span style={{ gridArea: "1/1", whiteSpace: "pre-line" }}>{shown}{shown.length < text.length ? "▌" : ""}</span>
    </span>
  );
}
