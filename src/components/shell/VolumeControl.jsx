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
          {muted ? "🔇" : volume < 0.4 ? "🔈" : "🔊"}
        </button>
        <input type="range" min="0" max="1" step="0.05" value={volume} aria-label="Volume"
          onChange={(event) => setVolume(parseFloat(event.target.value))}
          style={{ width: compact ? 60 : 76, height: 6, accentColor: "#ffcf38", cursor: "pointer" }} />
      </span>
    </Tooltip>
  );
}
