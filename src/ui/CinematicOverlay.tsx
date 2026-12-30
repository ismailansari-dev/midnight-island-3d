import { X, Play, RotateCcw } from 'lucide-react';
import { useWorldStore } from '../store/useWorldStore';

/**
 * Clean, romantic, customizable Cinematic Reel overlay driven by the real-time 3D scene timeline (30.8s).
 * Mirrors `90572.mp4` scene progression without copying promotional text or personal branding.
 */
export function CinematicOverlay() {
  const ce = useWorldStore((s) => s.cinematicElapsed);
  const stopCinematic = useWorldStore((s) => s.stopCinematic);
  const startCinematic = useWorldStore((s) => s.startCinematic);
  const playerName = useWorldStore((s) => s.playerName);
  const partnerName = useWorldStore((s) => s.partnerName);

  const caption =
    ce < 2.6 ? 'A midnight world made just for two.'
    : ce < 6.5 ? 'Every path holds a tiny glowing memory.'
    : ce < 8.6 ? 'Row beneath the lantern light.'
    : ce < 10.6 ? 'Listen to the campfire and the ocean together.'
    : ce < 14.5 ? 'Eight Polaroid moments lining the avenue.'
    : ce < 15.6 ? 'Draw a heart right across the stars.'
    : ce < 19.5 ? 'When the Clock Tower strikes midnight...'
    : ce < 22.0 ? 'Every memory bursts open as a giant heart.'
    : ce < 24.5 ? `${playerName} ♥ ${partnerName} — written in sparkler light.`
    : ce < 27.6 ? 'Look down. Our whole little world.'
    : 'Happy New Year 2027.';

  const pct = Math.min(100, (ce / 30.8) * 100);

  return (
    <div className="cinematic-overlay">
      <div className="cinematic-top">
        <div className="cinematic-badge">
          <Play size={12} fill="currentColor" /> Cinematic Reel · {ce.toFixed(1)}s / 30.8s
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="ghost-pill" onClick={startCinematic}><RotateCcw size={14} /> Replay</button>
          <button className="ghost-pill" onClick={stopCinematic}><X size={14} /> Exit</button>
        </div>
      </div>

      <div className="cinematic-caption-wrap">
        <div className="cinematic-caption">{caption}</div>
        <div className="cinematic-progress">
          <div className="cinematic-progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}
