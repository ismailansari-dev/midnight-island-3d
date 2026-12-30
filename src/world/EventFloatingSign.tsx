import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Highlighted 3D floating billboard sign placed cleanly above every interactive event.
 * Always faces the active camera so visitors standing at the center (Big Ben) or walking
 * anywhere on the island can instantly read what each attraction is!
 */
export function EventFloatingSign({
  title,
  accent = '#FFD97A',
  y = 6.2,
  scale = 1.0,
}: {
  title: string;
  accent?: string;
  y?: number;
  scale?: number;
}) {
  const spriteRef = useRef<THREE.Sprite>(null);

  const texture = useMemo(() => {
    const w = 768;
    const h = 160;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);

    // Soft outer neon halo
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 24;
    ctx.fillStyle = 'rgba(10, 14, 28, 0.86)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    const rx = 28;
    const px = 28;
    const py = 26;
    const rw = w - px * 2;
    const rh = h - py * 2;
    ctx.beginPath();
    ctx.moveTo(px + rx, py);
    ctx.lineTo(px + rw - rx, py);
    ctx.quadraticCurveTo(px + rw, py, px + rw, py + rx);
    ctx.lineTo(px + rw, py + rh - rx);
    ctx.quadraticCurveTo(px + rw, py + rh, px + rw - rx, py + rh);
    ctx.lineTo(px + rx, py + rh);
    ctx.quadraticCurveTo(px, py + rh, px, py + rh - rx);
    ctx.lineTo(px, py + rx);
    ctx.quadraticCurveTo(px, py, px + rx, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Subtle top accent sheen
    const grad = ctx.createLinearGradient(0, py, 0, py + rh * 0.55);
    grad.addColorStop(0, 'rgba(255,255,255,0.14)');
    grad.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(px + 20, py + 4, rw - 40, rh * 0.45);

    // Crisp uppercase highlighted label
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 56px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title.toUpperCase(), w / 2, h / 2 + 2);
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [title, accent]);

  useFrame((state) => {
    if (spriteRef.current) {
      spriteRef.current.position.y = y + Math.sin(state.clock.elapsedTime * 1.9 + title.length) * 0.14;
    }
  });

  return (
    <sprite ref={spriteRef} position={[0, y, 0]} scale={[7.2 * scale, 1.5 * scale, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  );
}
