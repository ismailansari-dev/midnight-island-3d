import { useRef, useState } from 'react';
import { Pencil, Undo2, X } from 'lucide-react';
import { useWorldStore } from '../store/useWorldStore';
import { audio } from '../utils/audio';

/**
 * White-framed Sky Desk drawing modal faithfully matching video `03:00–03:12`:
 *  - Deep navy canvas ("Draw or write something")
 *  - "Write our names" button left + coral "Light up the sky" button right
 *  - Closes modal and animates glowing comet stroke right across the starry sky!
 */
export function SkyWritePad() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [messageText, setMessageText] = useState<string>(() => {
    try { return localStorage.getItem('midnight-skydesk-message') || ''; } catch { return ''; }
  });
  const [errorMsg, setErrorMsg] = useState('');
  const ptsRef = useRef<[number, number][]>([]);
  const addSkyStroke = useWorldStore((s) => s.addSkyStroke);
  const clearSkyStrokes = useWorldStore((s) => s.clearSkyStrokes);
  const triggerSkyReveal = useWorldStore((s) => s.triggerSkyReveal);
  const setMode = useWorldStore((s) => s.setMode);
  const spawnLantern = useWorldStore((s) => s.spawnLantern);
  const spawnHeartBurst = useWorldStore((s) => s.spawnHeartBurst);
  const markActivityDone = useWorldStore((s) => s.markActivityDone);
  const setSubtitle = useWorldStore((s) => s.setSubtitle);

  const getNormPt = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)];
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setDrawing(true);
    setHasStroke(true);
    ptsRef.current = [getNormPt(e)];
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !canvasRef.current) return;
    ptsRef.current.push(getNormPt(e));
    const ctx = canvasRef.current.getContext('2d')!;
    const slice = ptsRef.current.slice(-3);
    if (slice.length < 2) return;
    ctx.strokeStyle = '#FFF5D6';
    ctx.shadowColor = '#FFD479';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    slice.forEach(([px, py], i) => {
      const cx = ((px + 1) / 2) * canvasRef.current!.width;
      const cy = ((1 - py) / 2) * canvasRef.current!.height;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
  };

  const onUp = () => setDrawing(false);

  const handleLightUp = () => {
    const trimmed = messageText.trim();
    if (!trimmed && ptsRef.current.length <= 2) {
      setErrorMsg('Please write a message or draw on the board first.');
      return;
    }
    setErrorMsg('');
    if (trimmed) {
      try { localStorage.setItem('midnight-skydesk-message', trimmed); } catch {}
      window.dispatchEvent(new CustomEvent('midnight-skydesk-message', { detail: trimmed }));
    }
    if (ptsRef.current.length > 2) {
      addSkyStroke([...ptsRef.current]);
    }
    triggerSkyReveal();
    spawnLantern(12.2, 2.2, 2.4);
    spawnHeartBurst(11.8, 3.2, 2.8, 6);
    markActivityDone('skywrite');
    setSubtitle(trimmed ? 'Message posted on the Sky Desk white board!' : 'The whole sea can read that.');
    setTimeout(() => setSubtitle(''), 4200);
    audio.playChime(760);
    setMode('explore');
  };

  const handleHeartPreset = () => {
    const heart: [number, number][] = Array.from({ length: 42 }, (_, i) => {
      const t = (i / 41) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return [hx / 19, hy / 19];
    });
    ptsRef.current = heart;
    setHasStroke(true);
    const c = canvasRef.current;
    if (c) {
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.strokeStyle = '#FFF5D6';
      ctx.shadowColor = '#FFD479';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      heart.forEach(([px, py], i) => {
        const cx = ((px + 1) / 2) * c.width;
        const cy = ((1 - py) / 2) * c.height;
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
    }
  };

  const handleClear = () => {
    ptsRef.current = [];
    setHasStroke(false);
    clearSkyStrokes();
    canvasRef.current?.getContext('2d')?.clearRect(0, 0, 420, 220);
  };

  return (
    <div className="modal-backdrop">
      <div className="skydesk-modal">
        <button className="modal-close-dark" onClick={() => setMode('explore')} aria-label="Close"><X size={16} /></button>
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#111827', marginBottom: 6 }}>Sky Desk — Write a Message</div>
          <textarea
            value={messageText}
            onChange={(e) => { setMessageText(e.target.value); setErrorMsg(''); }}
            placeholder="Write a message to display on the white board..."
            maxLength={180}
            rows={3}
            style={{
              width: '100%',
              background: '#FFFFFF',
              color: '#111827',
              border: '1.5px solid #cbd5e1',
              borderRadius: 12,
              padding: '10px 12px',
              fontSize: 14,
              resize: 'none',
              boxSizing: 'border-box',
            }}
          />
          {errorMsg && <div style={{ color: '#dc2626', fontSize: 12, marginTop: 4 }}>{errorMsg}</div>}
        </div>
        <div className="skydesk-canvas-wrap">
          {!hasStroke && <div className="skydesk-placeholder">Draw or write something</div>}
          <canvas
            ref={canvasRef}
            width={420}
            height={220}
            className="skydesk-canvas"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerLeave={onUp}
          />
        </div>
        <div className="skydesk-actions">
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="skydesk-btn-soft" onClick={handleHeartPreset}>Draw a heart</button>
            <button className="skydesk-btn-soft" onClick={handleClear} aria-label="Undo"><Undo2 size={15} /></button>
          </div>
          <button className="skydesk-btn-coral" onClick={handleLightUp}>
            <Pencil size={15} /> Light up the sky
          </button>
        </div>
      </div>
    </div>
  );
}
