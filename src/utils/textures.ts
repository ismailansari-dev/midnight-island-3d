import * as THREE from 'three';
import type { PolaroidMemory } from '../types';

const cache = new Map<string, THREE.CanvasTexture>();

function makeTex(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const existing = cache.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  cache.set(key, tex);
  return tex;
}

export function getCobblestoneTexture(repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  return makeTex(
    `cobble_v3_${repeatX}_${repeatY}`,
    256,
    256,
    (ctx, w, h) => {
      // Soft warm sandy-beige mortar matching live AlwaysYou avenue flagstones
      ctx.fillStyle = '#9D9385';
      ctx.fillRect(0, 0, w, h);
      const rows = 6;
      const rh = h / rows;
      const tones = ['#C8BFB2', '#BDB4A6', '#D1C8BC', '#B7AEA0', '#C4BBB0'];
      for (let r = 0; r < rows; r++) {
        const cols = 4;
        const cw = w / cols;
        const offset = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const jitter = ((Math.sin(r * 13.7 + c * 7.3) + 1) * 0.5) * 3;
          const x = c * cw + offset + 3 + jitter * 0.5;
          const y = r * rh + 3 + jitter * 0.4;
          const bw = cw - 6 - jitter;
          const bh = rh - 6 - jitter * 0.5;
          ctx.fillStyle = tones[Math.abs(r * 7 + c * 3) % tones.length];
          ctx.beginPath();
          ctx.roundRect(x, y, bw, bh, 11);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,250,242,0.16)';
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, Math.max(4, bw - 8), 4, 3);
          ctx.fill();
        }
      }
    },
    [repeatX, repeatY],
  );
}

export function getWoodPlankTexture(base = '#966F48', dark = '#6E4C2D', repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  return makeTex(
    `wood_${base}_${repeatX}_${repeatY}`,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const rh = h / rows;
      for (let i = 0; i < rows; i++) {
        ctx.fillStyle = i % 2 === 0 ? base : shade(base, -8);
        ctx.fillRect(0, i * rh + 2, w, rh - 4);
        // subtle grain lines
        ctx.strokeStyle = 'rgba(60,35,15,0.16)';
        ctx.lineWidth = 1.5;
        for (let g = 0; g < 3; g++) {
          ctx.beginPath();
          const gy = i * rh + 8 + g * 8;
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(w * 0.3, gy + (g - 1) * 3, w * 0.7, gy - (g - 1) * 2, w, gy);
          ctx.stroke();
        }
      }
    },
    [repeatX, repeatY],
  );
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (n >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 0xff) + amt));
  const b = Math.min(255, Math.max(0, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

export function getStripedTexture(c1: string, c2: string, stripes = 12, vertical = true): THREE.CanvasTexture {
  return makeTex(`stripe_${c1}_${c2}_${stripes}_${vertical}`, 256, 256, (ctx, w, h) => {
    const step = (vertical ? w : h) / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? c1 : c2;
      if (vertical) ctx.fillRect(i * step, 0, step + 1, h);
      else ctx.fillRect(0, i * step, w, step + 1);
    }
  });
}

export function getClockFaceTexture(): THREE.CanvasTexture {
  return makeTex('clock_face_v2', 512, 512, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.48;
    const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    grad.addColorStop(0, '#E8DFCA');
    grad.addColorStop(0.75, '#D2C5AA');
    grad.addColorStop(1, '#B3A487');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner antique gold ring
    ctx.strokeStyle = '#C69636';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 11, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp slate-navy hour ring ticks
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const r1 = r - (isHour ? 44 : 32);
      const r2 = r - 24;
      ctx.strokeStyle = isHour ? '#1E2D3D' : '#585245';
      ctx.lineWidth = isHour ? 6 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }

    // Classic serif numbers
    ctx.fillStyle = '#1E2733';
    ctx.font = 'bold 46px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
      const nr = r - 84;
      ctx.fillText(String(n), cx + Math.cos(a) * nr, cy + Math.sin(a) * nr + 2);
    }
  });
}

export function getBalloonEnvelopeTexture(): THREE.CanvasTexture {
  return makeTex('balloon_envelope', 512, 256, (ctx, w, h) => {
    const palette = ['#2FA18E', '#E8C547', '#D94D6A', '#6C5CE7', '#3B82C6', '#F4F1EA'];
    const cols = 12;
    const rows = 5;
    const cw = w / cols;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = palette[(c + r * 2) % palette.length];
        ctx.fillRect(c * cw, r * rh, cw + 1, rh + 1);
      }
    }
    // Crisp white belt ring
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(0, h * 0.48, w, 10);
  });
}

export function getYouOrMeTexture(): THREE.CanvasTexture {
  return makeTex('you_or_me_sign', 512, 160, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#6B2D5C');
    g.addColorStop(0.5, '#8A3B6E');
    g.addColorStop(1, '#5D2955');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,244,214,0.65)';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#FFF9EC';
    ctx.font = '700 84px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('You or me?', w / 2, h / 2 + 4);
  });
}

export function getPhotoBoothBackdropTexture(): THREE.CanvasTexture {
  return makeTex('booth_2027', 512, 384, (ctx, w, h) => {
    const stripes = 14;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ECA0AB' : '#F8DFE2';
      ctx.fillRect(i * sw, 0, sw + 1, h);
    }
    // Soft vignette glow
    const grad = ctx.createRadialGradient(w / 2, h * 0.32, 20, w / 2, h * 0.4, w * 0.65);
    grad.addColorStop(0, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(130,60,75,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = 'rgba(255,255,255,0.9)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 108px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2027', w / 2, 92);
  });
}

/** Paint a gorgeous romantic cozy illustration inside a Polaroid card theme. */
export function paintPolaroidArtwork(ctx: CanvasRenderingContext2D, theme: PolaroidMemory['theme'], w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  switch (theme) {
    case 'roses': {
      sky.addColorStop(0, '#2C334A');
      sky.addColorStop(1, '#584B59');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      // Warm garden fence arches
      ctx.strokeStyle = '#C9A86A';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(i * (w / 5), h * 0.15);
        ctx.lineTo(i * (w / 5), h * 0.72);
        ctx.stroke();
      }
      // Stone bench
      ctx.fillStyle = '#DCD3C3';
      ctx.fillRect(0, h * 0.7, w, h * 0.3);
      // Couple silhouettes
      ctx.fillStyle = '#1E1E2B';
      ctx.beginPath(); ctx.arc(w * 0.39, h * 0.42, 22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.61, h * 0.44, 21, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(w * 0.25, h * 0.5, w * 0.26, h * 0.34, 18); ctx.fill();
      ctx.beginPath(); ctx.roundRect(w * 0.49, h * 0.51, w * 0.25, h * 0.33, 18); ctx.fill();
      // Bouquet of roses!
      const roseColors = ['#D63E5F', '#F28BA3', '#FFBAC9', '#C02948'];
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = roseColors[i % roseColors.length];
        ctx.beginPath();
        ctx.arc(w * 0.52 + Math.cos(i * 1.4) * 26, h * 0.58 + Math.sin(i * 1.9) * 16, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'chai': {
      sky.addColorStop(0, '#1B2845');
      sky.addColorStop(1, '#3D4C6E');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      // Warm cafe table
      ctx.fillStyle = '#8C5B38';
      ctx.fillRect(0, h * 0.65, w, h * 0.35);
      // Hanging bokeh lights
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = `rgba(255,222,150,${0.25 + (i % 3) * 0.16})`;
        ctx.beginPath();
        ctx.arc((i * 41) % w, 25 + (i % 4) * 28, 12 + (i % 3) * 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Two glowing chai glasses
      for (const gx of [w * 0.36, w * 0.64]) {
        ctx.fillStyle = '#E8A55F';
        ctx.beginPath();
        ctx.roundRect(gx - 22, h * 0.48, 44, 62, 6);
        ctx.fill();
        ctx.fillStyle = '#FFF4DF';
        ctx.fillRect(gx - 20, h * 0.46, 40, 12);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(gx - 8, h * 0.4);
        ctx.quadraticCurveTo(gx + 6, h * 0.3, gx - 4, h * 0.22);
        ctx.stroke();
      }
      break;
    }
    case 'pier': {
      sky.addColorStop(0, '#0D1742');
      sky.addColorStop(0.55, '#274378');
      sky.addColorStop(1, '#1A7B8E');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      // Moon & reflection
      ctx.fillStyle = '#FFF6D8';
      ctx.beginPath(); ctx.arc(w * 0.72, h * 0.24, 24, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = `rgba(255,244,200,${0.4 - i * 0.04})`;
        ctx.fillRect(w * 0.72 - 22 + i * 2, h * 0.54 + i * 9, 44 - i * 4, 4);
      }
      // Wooden pier perspective
      ctx.fillStyle = '#6E492D';
      ctx.beginPath();
      ctx.moveTo(w * 0.15, h);
      ctx.lineTo(w * 0.85, h);
      ctx.lineTo(w * 0.62, h * 0.58);
      ctx.lineTo(w * 0.38, h * 0.58);
      ctx.closePath();
      ctx.fill();
      // Couple silhouettes
      ctx.fillStyle = '#181A2C';
      ctx.beginPath(); ctx.arc(w * 0.46, h * 0.47, 13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.54, h * 0.49, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(w * 0.42, h * 0.53, 20, 38);
      ctx.fillRect(w * 0.50, h * 0.54, 18, 36);
      break;
    }
    case 'lanterns': {
      sky.addColorStop(0, '#0C1232');
      sky.addColorStop(0.65, '#262C5E');
      sky.addColorStop(1, '#123A5C');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      // Warm floating lanterns
      const pts = [[0.2, 0.22, 16], [0.5, 0.16, 22], [0.78, 0.28, 14], [0.34, 0.42, 12], [0.68, 0.48, 18], [0.5, 0.34, 13]];
      for (const [px, py, rad] of pts) {
        const rg = ctx.createRadialGradient(w * px, h * py, 2, w * px, h * py, rad * 2.2);
        rg.addColorStop(0, '#FFF6CA');
        rg.addColorStop(0.4, 'rgba(255,184,90,0.7)');
        rg.addColorStop(1, 'rgba(255,140,40,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(w * px, h * py, rad * 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFE28A';
        ctx.beginPath(); ctx.roundRect(w * px - rad * 0.55, h * py - rad * 0.7, rad * 1.1, rad * 1.4, 5); ctx.fill();
      }
      ctx.fillStyle = '#0E243C';
      ctx.fillRect(0, h * 0.78, w, h * 0.22);
      break;
    }
    case 'beach': {
      sky.addColorStop(0, '#4F8EC9');
      sky.addColorStop(0.55, '#F3B489');
      sky.addColorStop(1, '#F9DC9E');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#2B9AAA';
      ctx.fillRect(0, h * 0.56, w, h * 0.2);
      ctx.fillStyle = '#E6D4B2';
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      // Waves foam
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, h * 0.72); ctx.quadraticCurveTo(w * 0.5, h * 0.68, w, h * 0.73); ctx.stroke();
      // Little heart drawn in sand
      ctx.strokeStyle = '#B89B73';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.89);
      ctx.bezierCurveTo(w * 0.38, h * 0.82, w * 0.42, h * 0.75, w * 0.5, h * 0.82);
      ctx.bezierCurveTo(w * 0.58, h * 0.75, w * 0.62, h * 0.82, w * 0.5, h * 0.89);
      ctx.stroke();
      break;
    }
    case 'sunset': {
      sky.addColorStop(0, '#2B2150');
      sky.addColorStop(0.42, '#C85E7E');
      sky.addColorStop(0.75, '#F9A96E');
      sky.addColorStop(1, '#FFE099');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FFF0B8';
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.68, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2B2040';
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      ctx.beginPath(); ctx.arc(w * 0.44, h * 0.62, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.56, h * 0.64, 15, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'fireworks': {
      sky.addColorStop(0, '#090E2B');
      sky.addColorStop(1, '#202B61');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      const bursts: [number, number, string][] = [[0.3, 0.32, '#FF7EA8'], [0.7, 0.28, '#FFE07D'], [0.5, 0.48, '#7BE8FF']];
      for (const [bx, by, col] of bursts) {
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(w * bx + Math.cos(a) * 8, h * by + Math.sin(a) * 8);
          ctx.lineTo(w * bx + Math.cos(a) * 42, h * by + Math.sin(a) * 42);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#FFF6D8';
      ctx.font = 'bold 46px "Cormorant Garamond", serif';
      ctx.textAlign = 'center';
      ctx.fillText('2027', w * 0.5, h * 0.82);
      break;
    }
    case 'stars':
    default: {
      sky.addColorStop(0, '#121942');
      sky.addColorStop(1, '#4C3B6E');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = 'rgba(255,248,220,0.85)';
        ctx.beginPath();
        ctx.arc((i * 73) % w, (i * 47) % (h * 0.8), (i % 3) + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      // Cute flower held up in foreground
      ctx.fillStyle = '#6B4230';
      ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.78, 52, 26, -0.1, 0, Math.PI * 2); ctx.fill();
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.fillStyle = '#FFF6FA';
        ctx.beginPath();
        ctx.arc(w * 0.5 + Math.cos(a) * 18, h * 0.56 + Math.sin(a) * 18, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#F7C948';
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.56, 12, 0, Math.PI * 2); ctx.fill();
      break;
    }
  }
}

const BUILTIN_ART_URLS: Partial<Record<PolaroidMemory['theme'], string>> = {
  roses: '/polaroids/mem_1_roses.jpg',
  stars: '/polaroids/mem_2_stars.jpg',
  chai: '/polaroids/mem_3_chai.jpg',
  beach: '/polaroids/mem_6_beach.jpg',
  sunset: '/polaroids/mem_7_sunset.jpg',
};

export function getPolaroidArtworkUrl(theme: PolaroidMemory['theme']): string | undefined {
  return BUILTIN_ART_URLS[theme];
}

export function getPolaroidTexture(mem: PolaroidMemory, customUrl?: string): THREE.CanvasTexture {
  const effectiveUrl = customUrl || BUILTIN_ART_URLS[mem.theme];
  const key = effectiveUrl ? `pol_${mem.id}_${effectiveUrl.slice(-22)}` : `pol_${mem.id}`;
  const existing = cache.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 300;
  const ctx = canvas.getContext('2d')!;
  const drawFrame = (img?: HTMLImageElement) => {
    ctx.fillStyle = '#FAF7F1';
    ctx.fillRect(0, 0, 256, 300);
    ctx.save();
    ctx.translate(16, 16);
    ctx.beginPath();
    ctx.rect(0, 0, 224, 224);
    ctx.clip();
    if (img) {
      const scale = Math.max(224 / img.width, 224 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (224 - dw) / 2, (224 - dh) / 2, dw, dh);
    } else {
      paintPolaroidArtwork(ctx, mem.theme, 224, 224);
    }
    ctx.restore();
    ctx.fillStyle = '#332C2A';
    ctx.font = '600 18px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText(mem.title, 128, 272);
    ctx.fillStyle = '#E04D70';
    ctx.font = '16px sans-serif';
    ctx.fillText('♥', 228, 272);
  };
  drawFrame();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);

  if (effectiveUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawFrame(img);
      tex.needsUpdate = true;
    };
    img.src = effectiveUrl;
  }
  return tex;
}

/** Texture atlas of all 8 illustrated memories wrapped around the Clock Tower Disco Ball! */
export function getCollageBallTexture(): THREE.CanvasTexture {
  const key = 'collage_ball_v2';
  const existing = cache.get(key);
  if (existing) return existing;
  const themes: PolaroidMemory['theme'][] = [
    'roses', 'chai', 'pier', 'stars', 'lanterns', 'beach', 'sunset', 'fireworks',
  ];
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const cols = 8;
  const rows = 4;
  const cw = canvas.width / cols;
  const rh = canvas.height / rows;
  ctx.fillStyle = '#FAF7F1';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const loaded: Partial<Record<PolaroidMemory['theme'], HTMLImageElement>> = {};
  const repaint = () => {
    ctx.fillStyle = '#FAF7F1';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const theme = themes[(c + r * 3) % themes.length];
        ctx.save();
        ctx.translate(c * cw + 4, r * rh + 4);
        ctx.beginPath();
        ctx.rect(0, 0, cw - 8, rh - 8);
        ctx.clip();
        const img = loaded[theme];
        if (img) ctx.drawImage(img, 0, 0, cw - 8, rh - 8);
        else paintPolaroidArtwork(ctx, theme, cw - 8, rh - 8);
        ctx.restore();
      }
    }
    tex.needsUpdate = true;
  };

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  repaint();

  for (const theme of themes) {
    const url = BUILTIN_ART_URLS[theme];
    if (!url) continue;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loaded[theme] = img;
      repaint();
    };
    img.src = url;
  }
  return tex;
}

/** Soft glowing circular radial sprite texture for sparkles / lights / glow halos. */
export function getGlowTexture(): THREE.CanvasTexture {
  return makeTex('soft_glow', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,252,240,1)');
    g.addColorStop(0.28, 'rgba(255,235,190,0.68)');
    g.addColorStop(0.65, 'rgba(255,215,170,0.16)');
    g.addColorStop(1, 'rgba(255,215,170,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}
