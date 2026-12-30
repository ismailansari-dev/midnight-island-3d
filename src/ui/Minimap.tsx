import { useWorldStore } from '../store/useWorldStore';
import { PATH_SEGMENTS, WORLD_LANDMARKS } from '../world/layout';

/**
 * Circular translucent minimap in the top-right corner matching `gameplay_008`, `gameplay_014`, `cinematic_006`.
 * Clicking any landmark marker teleports the couple right there for effortless exploration!
 */
export function Minimap() {
  const playerPos = useWorldStore((s) => s.playerPos);
  const playerRotY = useWorldStore((s) => s.playerRotY);
  const remotePlayers = useWorldStore((s) => s.remotePlayers);
  const requestTeleport = useWorldStore((s) => s.requestTeleport);

  const scale = 0.56;
  const toMap = (x: number, z: number) => ({
    mx: 52 + x * scale,
    my: 54 + z * scale,
  });

  const p = toMap(playerPos[0], playerPos[2]);
  const landmarks = [
    { key: 'clock', x: 0, z: 8.5, col: '#FFE27A', label: 'Big Ben Tower' },
    { key: 'dance', x: WORLD_LANDMARKS.danceFloor.x, z: WORLD_LANDMARKS.danceFloor.z, col: '#7AD7FF', label: 'Dance Floor' },
    { key: 'balloon', x: WORLD_LANDMARKS.hotAirBalloon.x, z: WORLD_LANDMARKS.hotAirBalloon.z, col: '#FF96C7', label: 'Hot Air Balloon' },
    { key: 'quiz', x: WORLD_LANDMARKS.quizStage.x, z: WORLD_LANDMARKS.quizStage.z, col: '#D4B07A', label: 'ArchCraft Pavilion' },
    { key: 'chai', x: WORLD_LANDMARKS.chaiStall.x, z: WORLD_LANDMARKS.chaiStall.z + 2.6, col: '#D4A373', label: 'Coffee Shop' },
    { key: 'booth', x: WORLD_LANDMARKS.photoBooth.x, z: WORLD_LANDMARKS.photoBooth.z + 1.6, col: '#FFA6C9', label: '2027 Photo Booth' },
    { key: 'pier', x: 3.68, z: -66.5, col: '#E8D5B0', label: 'Sunrise Pier' },
    { key: 'fire', x: WORLD_LANDMARKS.campfire.x - 1.6, z: WORLD_LANDMARKS.campfire.z + 1.2, col: '#FF884D', label: 'Campfire' },
    { key: 'boat', x: WORLD_LANDMARKS.rowboatDock.x, z: WORLD_LANDMARKS.rowboatDock.z, col: '#5EEAD4', label: 'Rowboat Dock' },
    { key: 'draw', x: WORLD_LANDMARKS.skyWriteEasel.x - 0.8, z: WORLD_LANDMARKS.skyWriteEasel.z + 1.2, col: '#FFF3B0', label: 'Sky-Writing' },
  ];

  return (
    <div className="minimap-shell" title="Click a landmark dot to visit">
      <svg viewBox="0 0 104 104" width="100%" height="100%">
        {/* Ocean backdrop */}
        <circle cx="52" cy="52" r="51" fill="rgba(12, 20, 48, 0.80)" />
        {/* Island silhouette */}
        <ellipse cx="52" cy="54" rx="41" ry="39" fill="rgba(68, 98, 72, 0.36)" stroke="rgba(196, 180, 152, 0.45)" strokeWidth="2" />
        {/* Wooden pier sticking north */}
        <rect x="51.2" y="3" width="5.2" height="24" rx="2" fill="rgba(156, 118, 76, 0.85)" />
        {/* Paths */}
        {PATH_SEGMENTS.map((s, i) => {
          const a = toMap(s.from[0], s.from[1]);
          const b = toMap(s.to[0], s.to[1]);
          return (
            <line key={i} x1={a.mx} y1={a.my} x2={b.mx} y2={b.my} stroke="rgba(235, 224, 200, 0.55)" strokeWidth="2.4" strokeLinecap="round" />
          );
        })}
        {/* Plaza circle */}
        <circle cx="52" cy="54" r="11" fill="rgba(223, 216, 202, 0.45)" stroke="rgba(59, 142, 165, 0.8)" strokeWidth="1.5" />
        {/* Clickable Landmark Pins */}
        {landmarks.map((lm) => {
          const pt = toMap(lm.x, lm.z);
          return (
            <g key={lm.key} style={{ cursor: 'pointer' }} onClick={() => requestTeleport(lm.x, lm.z)}>
              <circle cx={pt.mx} cy={pt.my} r="4.2" fill={lm.col} stroke="#10183A" strokeWidth="1.1">
                <title>{lm.label}</title>
              </circle>
            </g>
          );
        })}
        {/* Connected remote players */}
        {Object.values(remotePlayers).map((rp) => {
          const pt = toMap(rp.x, rp.z);
          return <circle key={rp.id} cx={pt.mx} cy={pt.my} r="3.4" fill="#FF79B0" stroke="#FFFFFF" strokeWidth="1" />;
        })}
        {/* Local Player Arrow */}
        <g transform={`translate(${p.mx}, ${p.my}) rotate(${(-playerRotY * 180) / Math.PI + 180})`}>
          <polygon points="0,-5.8 4,4.4 0,2.2 -4,4.4" fill="#FF5D7A" stroke="#FFFFFF" strokeWidth="1.2" />
        </g>
      </svg>
    </div>
  );
}
