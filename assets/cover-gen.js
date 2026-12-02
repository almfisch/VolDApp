// Deterministic mathematical 512x512 PNG cover generator (12 curated dark-editorial palettes, 9 patterns)
window.SVCoverGen = (function () {
  function hashString(str) {
    let h1 = 0xdeadbeef ^ str.length;
    let h2 = 0x41c6ce57 ^ str.length;
    let h3 = 0x9e3779b9 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
      h3 = Math.imul(h3 ^ ch, 2246822519);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h3 ^ (h3 >>> 13), 3266489909);
    h3 = Math.imul(h3 ^ (h3 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return [h1 >>> 0, h2 >>> 0, h3 >>> 0];
  }

  function createPrng(seed) {
    let [a, b, c] = hashString(seed);
    return function () {
      a >>>= 0; b >>>= 0; c >>>= 0;
      const t = (a + b) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
  }

  const PALETTES = [
    { bg1: '#0d061a', bg2: '#230a38', c1: '#ffb32c', c2: '#ff2e93', c3: '#9b2cff' },
    { bg1: '#041318', bg2: '#0b2b36', c1: '#2dd4bf', c2: '#0ea5e9', c3: '#67e8f9' },
    { bg1: '#140907', bg2: '#2d130b', c1: '#fb923c', c2: '#ea580c', c3: '#facc15' },
    { bg1: '#070e1b', bg2: '#142642', c1: '#93c5fd', c2: '#38bdf8', c3: '#e2e8f0' },
    { bg1: '#05130e', bg2: '#0c2c21', c1: '#34d399', c2: '#10b981', c3: '#fcd34d' },
    { bg1: '#16060b', bg2: '#330b18', c1: '#fb7185', c2: '#e11d48', c3: '#fda4af' },
    { bg1: '#120f08', bg2: '#282010', c1: '#f59e0b', c2: '#fde68a', c3: '#d97706' },
    { bg1: '#060a1e', bg2: '#101d47', c1: '#60a5fa', c2: '#3b82f6', c3: '#a5b4fc' },
    { bg1: '#0c1209', bg2: '#1d2b15', c1: '#a3e635', c2: '#eab308', c3: '#d9f99d' },
    { bg1: '#160b10', bg2: '#2d1521', c1: '#f472b6', c2: '#fb923c', c3: '#fbcfe8' },
    { bg1: '#0a0b0f', bg2: '#1e212b', c1: '#f8fafc', c2: '#94a3b8', c3: '#cbd5e1' },
    { bg1: '#051218', bg2: '#0e2836', c1: '#22d3ee', c2: '#14b8a6', c3: '#fb7185' },
  ];

  function generateDataUrl(seed, variant) {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const rand = createPrng((variant || 'song') + ':' + seed);
    const pal = PALETTES[Math.floor(rand() * PALETTES.length)];
    const pattern = Math.floor(rand() * 9);

    const angle = rand() * Math.PI * 2;
    const gx = Math.cos(angle) * size * 0.5;
    const gy = Math.sin(angle) * size * 0.5;
    const bgGrad = ctx.createLinearGradient(size / 2 - gx, size / 2 - gy, size / 2 + gx, size / 2 + gy);
    bgGrad.addColorStop(0, pal.bg1);
    bgGrad.addColorStop(1, pal.bg2);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 3; i++) {
      const ox = rand() * size;
      const oy = rand() * size;
      const r = size * (0.32 + rand() * 0.42);
      const orb = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
      const color = i === 0 ? pal.c3 : i === 1 ? pal.c2 : pal.c1;
      orb.addColorStop(0, color + '3d');
      orb.addColorStop(0.55, color + '12');
      orb.addColorStop(1, 'transparent');
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, size, size);
    }

    const strokeGrad = ctx.createLinearGradient(0, 0, size, size);
    strokeGrad.addColorStop(0, pal.c1);
    strokeGrad.addColorStop(0.5, pal.c2);
    strokeGrad.addColorStop(1, pal.c3);

    ctx.save();
    if (pattern === 0) {
      const ribbons = 18 + Math.floor(rand() * 12);
      const baseFreq = 0.008 + rand() * 0.012;
      const phase = rand() * Math.PI * 2;
      ctx.translate(size / 2, size / 2);
      ctx.rotate((rand() - 0.5) * 0.7);
      ctx.translate(-size / 2, -size / 2);
      for (let r = 0; r < ribbons; r++) {
        const t = r / ribbons;
        const yOff = size * (0.14 + t * 0.72);
        const amp = 28 + Math.sin(t * Math.PI) * (58 + rand() * 35);
        ctx.beginPath();
        for (let x = -40; x <= size + 40; x += 6) {
          const y = yOff + Math.sin(x * baseFreq + phase + t * 2.8) * amp + Math.cos(x * baseFreq * 1.9 - t * 4.2) * (amp * 0.32);
          if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = strokeGrad;
        ctx.globalAlpha = 0.22 + Math.sin(t * Math.PI) * 0.65;
        ctx.lineWidth = 1.2 + Math.sin(t * Math.PI) * 2.6;
        ctx.stroke();
      }
    } else if (pattern === 1) {
      const fx = 2 + Math.floor(rand() * 5);
      const fy = 3 + Math.floor(rand() * 5);
      const delta = rand() * Math.PI;
      const layers = 5 + Math.floor(rand() * 3);
      for (let l = 0; l < layers; l++) {
        const scale = 125 + l * 22;
        ctx.beginPath();
        for (let i = 0; i <= 600; i++) {
          const t = (i / 600) * Math.PI * 2;
          const x = size / 2 + Math.sin(fx * t + delta + l * 0.14) * scale;
          const y = size / 2 + Math.sin(fy * t + l * 0.2) * scale;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = strokeGrad;
        ctx.globalAlpha = 0.25 + (l / layers) * 0.55;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    } else if (pattern === 2) {
      const cx = size * (0.4 + rand() * 0.2);
      const cy = size * (0.4 + rand() * 0.2);
      const rings = 16 + Math.floor(rand() * 10);
      const lobes = 3 + Math.floor(rand() * 6);
      const phase = rand() * Math.PI * 2;
      for (let r = 1; r <= rings; r++) {
        const baseR = 26 + r * 14;
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          const theta = (i / 180) * Math.PI * 2;
          const rad = baseR + Math.sin(theta * lobes + phase + r * 0.18) * (4 + r * 0.7);
          const x = cx + Math.cos(theta) * rad;
          const y = cy + Math.sin(theta) * rad;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = strokeGrad;
        ctx.globalAlpha = 0.2 + (r / rings) * 0.55;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    } else if (pattern === 3) {
      const cols = 6;
      const step = size / cols;
      const pts = [];
      for (let y = 0; y <= cols; y++) {
        pts[y] = [];
        for (let x = 0; x <= cols; x++) {
          pts[y][x] = {
            x: x * step + (x === 0 || x === cols ? 0 : (rand() - 0.5) * step * 0.65),
            y: y * step + (y === 0 || y === cols ? 0 : (rand() - 0.5) * step * 0.65),
          };
        }
      }
      for (let y = 0; y < cols; y++) {
        for (let x = 0; x < cols; x++) {
          const tris = [[pts[y][x], pts[y][x+1], pts[y+1][x+1]], [pts[y][x], pts[y+1][x+1], pts[y+1][x]]];
          for (const tri of tris) {
            ctx.beginPath();
            ctx.moveTo(tri[0].x, tri[0].y);
            ctx.lineTo(tri[1].x, tri[1].y);
            ctx.lineTo(tri[2].x, tri[2].y);
            ctx.closePath();
            const pick = rand();
            ctx.fillStyle = pick < 0.33 ? pal.c1 : pick < 0.66 ? pal.c2 : pal.c3;
            ctx.globalAlpha = 0.05 + rand() * 0.14;
            ctx.fill();
            ctx.strokeStyle = strokeGrad;
            ctx.globalAlpha = 0.35;
            ctx.lineWidth = 1.25;
            ctx.stroke();
          }
        }
      }
    } else if (pattern === 4) {
      const cx = size / 2;
      const cy = size / 2;
      const count = 16;
      for (let i = 0; i < count; i++) {
        const r = 38 + i * (185 / count);
        const start = rand() * Math.PI * 2;
        const span = Math.PI * (0.35 + rand() * 1.35);
        ctx.beginPath();
        ctx.arc(cx, cy, r, start, start + span);
        ctx.strokeStyle = i % 3 === 0 ? pal.c1 : i % 3 === 1 ? pal.c2 : pal.c3;
        ctx.globalAlpha = 0.4 + rand() * 0.5;
        ctx.lineWidth = i % 4 === 0 ? 4.2 : 1.8;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    } else if (pattern === 5) {
      const f1 = 0.007 + rand() * 0.01;
      const f2 = 0.007 + rand() * 0.01;
      const off = rand() * 10;
      for (let i = 0; i < 80; i++) {
        let x = rand() * size;
        let y = rand() * size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 34; s++) {
          const ang = Math.sin(x * f1 + off) * Math.PI + Math.cos(y * f2 - off) * Math.PI;
          x += Math.cos(ang) * 8;
          y += Math.sin(ang) * 8;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = i % 3 === 0 ? pal.c1 : i % 3 === 1 ? pal.c2 : pal.c3;
        ctx.globalAlpha = 0.25 + rand() * 0.45;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else if (pattern === 6) {
      const rows = 24;
      const peakX = size * (0.3 + rand() * 0.4);
      const seedPhase = rand() * 10;
      for (let r = 0; r < rows; r++) {
        const baseY = 72 + (r / (rows - 1)) * (size - 144);
        ctx.beginPath();
        for (let x = 36; x <= size - 36; x += 6) {
          const dist = Math.abs(x - peakX) / (size * 0.34);
          const bell = Math.exp(-dist * dist * 2.2);
          const wave = (Math.sin(x * 0.045 + r * 0.55 + seedPhase) * 0.5 + Math.cos(x * 0.09 - r * 0.35) * 0.5 + 1) * 0.5;
          const y = baseY - bell * (28 + wave * 54);
          if (x === 36) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = r % 3 === 0 ? pal.c1 : r % 3 === 1 ? pal.c2 : pal.c3;
        ctx.globalAlpha = 0.35 + (r / rows) * 0.55;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    } else if (pattern === 7) {
      const cx = size / 2;
      const cy = size / 2;
      const bars = 64 + Math.floor(rand() * 32);
      const innerR = 64 + rand() * 26;
      const fA = 2 + Math.floor(rand() * 5);
      const fB = 5 + Math.floor(rand() * 7);
      const ph = rand() * Math.PI * 2;
      for (let i = 0; i < bars; i++) {
        const theta = (i / bars) * Math.PI * 2;
        const mag = 0.5 + 0.3 * Math.sin(theta * fA + ph) + 0.2 * Math.cos(theta * fB - ph * 1.4);
        const outerR = innerR + 30 + mag * 120;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(theta) * innerR, cy + Math.sin(theta) * innerR);
        ctx.lineTo(cx + Math.cos(theta) * outerR, cy + Math.sin(theta) * outerR);
        ctx.strokeStyle = i % 3 === 0 ? pal.c1 : i % 3 === 1 ? pal.c2 : pal.c3;
        ctx.globalAlpha = 0.35 + mag * 0.55;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, innerR - 8, 0, Math.PI * 2);
      ctx.strokeStyle = strokeGrad;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      const cells = 4 + Math.floor(rand() * 2);
      const pad = 44;
      const cell = (size - pad * 2) / cells;
      for (let y = 0; y < cells; y++) {
        for (let x = 0; x < cells; x++) {
          const x0 = pad + x * cell;
          const y0 = pad + y * cell;
          const mode = Math.floor(rand() * 4);
          const col = rand() < 0.33 ? pal.c1 : rand() < 0.66 ? pal.c2 : pal.c3;
          ctx.save();
          ctx.beginPath();
          ctx.rect(x0, y0, cell, cell);
          ctx.clip();
          if (mode === 0 || mode === 1) {
            const corner = Math.floor(rand() * 4);
            const ax = corner === 0 || corner === 3 ? x0 : x0 + cell;
            const ay = corner === 0 || corner === 1 ? y0 : y0 + cell;
            ctx.beginPath();
            ctx.arc(ax, ay, cell * 0.92, 0, Math.PI * 2);
            if (mode === 0) {
              ctx.fillStyle = col;
              ctx.globalAlpha = 0.18 + rand() * 0.25;
              ctx.fill();
            }
            ctx.strokeStyle = col;
            ctx.globalAlpha = 0.6;
            ctx.lineWidth = 2;
            ctx.stroke();
          } else if (mode === 2) {
            ctx.beginPath();
            ctx.arc(x0 + cell / 2, y0 + cell / 2, cell * 0.34, 0, Math.PI * 2);
            ctx.strokeStyle = col;
            ctx.globalAlpha = 0.65;
            ctx.lineWidth = 2;
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(x0, y0 + cell);
            ctx.lineTo(x0 + cell, y0);
            ctx.strokeStyle = col;
            ctx.globalAlpha = 0.45;
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }
    ctx.restore();

    if (variant === 'playlist') {
      ctx.save();
      ctx.strokeStyle = strokeGrad;
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, size - 40, size - 40);
      ctx.restore();
    }

    const vig = ctx.createRadialGradient(size / 2, size / 2, size * 0.25, size / 2, size / 2, size * 0.72);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, 'rgba(6, 3, 14, 0.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, size, size);

    return canvas.toDataURL('image/png');
  }

  return { generateDataUrl };
})();
