import { useEffect, useState } from "react";
import { AudioEngine } from "../../audio.js";
import { Tooltip } from "../Tooltip.jsx";
import "./shell.css";

const VOLUME_EVENT = "grattini:volume-change";

export function VolumeControl({ compact = false }) {
  const [volume, setVolumeState] = useState(AudioEngine.getVolume());

  useEffect(() => {
    const syncVolume = (event) => setVolumeState(event.detail ?? AudioEngine.getVolume());
    window.addEventListener(VOLUME_EVENT, syncVolume);
    return () => window.removeEventListener(VOLUME_EVENT, syncVolume);
  }, []);

  const setVolume = (nextVolume) => {
    AudioEngine.setVolume(nextVolume);
    setVolumeState(AudioEngine.getVolume());
    window.dispatchEvent(new CustomEvent(VOLUME_EVENT, { detail: AudioEngine.getVolume() }));
  };

  const muted = volume === 0;

  return (
    <Tooltip text="Volume. Clicca l'icona per il muto.">
      <span className="sh-pill" style={{ padding: "0 10px" }}>
        <button type="button" onClick={() => setVolume(muted ? 0.7 : 0)}
          aria-label={muted ? "Riattiva audio" : "Disattiva audio"}
          style={{ background: "none", border: "none", padding: 0, color: "inherit", fontSize: 18, lineHeight: 1, cursor: "pointer" }}>
          <svg viewBox="0 0 24 20" aria-hidden="true" width="23" height="20" shapeRendering="crispEdges">
            <path fill="currentColor" d="M1 7h5l7-6v18l-7-6H1Z"/>
            <g stroke={muted?"#ff8b67":"#ffce42"} fill="none" strokeWidth="2">
              {muted?<path d="m16 7 6 6m-6 0 6-6"/>:<><path d="m16 6 2 2v4l-2 2"/>{volume>=.4&&<path d="m19 3 3 3v8l-3 3"/>}</>}
            </g>
          </svg>
        </button>
        <input className="sh-volume" type="range" min="0" max="1" step="0.05" value={volume} aria-label="Volume"
          onChange={(event) => setVolume(parseFloat(event.target.value))}
          style={{ width: compact ? 60 : 76, height: 6, accentColor: "#ffcf38", cursor: "pointer" }} />
      </span>
    </Tooltip>
  );
}
