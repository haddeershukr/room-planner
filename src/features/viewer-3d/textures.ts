import * as THREE from 'three';

/** Every texture is painted once in code: no downloads, no licences, and it works offline. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('2D canvas unavailable');
  draw(c);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const once = <T,>(make: () => T): (() => T) => { let v: T | undefined; return () => (v ??= make()); };

/** Greyscale grain running along U; multiplied by the piece's colour. */
function grain(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number, strength: number) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let i = 0; i < h * 0.55; i++) {
    const yy = y + r() * h, a = r() * strength, bend = (r() - 0.5) * 9;
    c.strokeStyle = r() < 0.62 ? `rgba(92,56,22,${a})` : `rgba(255,248,236,${a * 1.2})`;
    c.lineWidth = 0.6 + r() * 1.9;
    c.beginPath(); c.moveTo(x - 10, yy);
    c.bezierCurveTo(x + w * 0.3, yy + bend, x + w * 0.65, yy - bend, x + w + 10, yy + bend * 0.4);
    c.stroke();
  }
  c.restore();
}

export const woodTexture = once(() => paint(1024, 512, (c) => { c.fillStyle = '#fbf4ea'; c.fillRect(0, 0, 1024, 512); grain(c, 0, 0, 1024, 512, rng(7), 0.13); }));

/** 192 × 192 cm of staggered boards, 16 cm wide. */
export const FLOOR_TILE = 1.92;
export const floorTexture = once(() => paint(1536, 1536, (c) => {
  const r = rng(21), board = 128;
  for (let row = 0; row < 12; row++) {
    const shift = (row * 577) % 1536;
    for (let k = 0; k < 2; k++) {
      const tone = 226 + r() * 29;
      for (const wrap of [0, -1536]) {
        const x = shift + k * 768 + wrap;
        c.fillStyle = `rgb(${tone},${tone - 5},${tone - 11})`;
        c.fillRect(x, row * board, 768, board);
        grain(c, x, row * board, 768, board, rng(row * 31 + k * 7 + 3), 0.12);
        c.fillStyle = 'rgba(66,40,18,.42)';
        c.fillRect(x, row * board, 1.6, board); c.fillRect(x, row * board, 768, 1.6);
      }
    }
  }
}));

export const clothBump = once(() => paint(256, 256, (c) => {
  c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) { const on = ((x + y) / 4) % 2 === 0; c.fillStyle = on ? '#9c9c9c' : '#666'; c.fillRect(x, y, 3, 3); }
}, false));

/** Ribbed knit for throws. */
export const knitBump = once(() => paint(128, 128, (c) => {
  c.fillStyle = '#555'; c.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) for (let y = 0; y < 128; y += 16) {
    c.fillStyle = '#d8d8d8'; c.beginPath(); c.ellipse(x + 5, y + 8, 3.6, 8.5, 0.5, 0, 7); c.fill();
    c.beginPath(); c.ellipse(x + 12, y + 8, 3.6, 8.5, -0.5, 0, 7); c.fill();
  }
}, false));

export const ginghamTexture = once(() => paint(128, 128, (c) => {
  c.fillStyle = '#fffaf2'; c.fillRect(0, 0, 128, 128);
  c.fillStyle = 'rgba(122,134,104,.5)';
  c.fillRect(0, 0, 64, 128); c.fillRect(0, 0, 128, 64);
}));

export const weaveBump = once(() => paint(256, 128, (c) => {
  c.fillStyle = '#333'; c.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { c.fillStyle = (x + y) % 2 ? '#e0e0e0' : '#8a8a8a'; c.beginPath(); c.roundRect(x * 16 + 1, y * 16 + 2, 14, 12, 5); c.fill(); }
}, false));

export const screenTexture = once(() => paint(512, 320, (c) => {
  const g = c.createLinearGradient(0, 0, 512, 320); g.addColorStop(0, '#f3ead9'); g.addColorStop(1, '#dfe5d6');
  c.fillStyle = g; c.fillRect(0, 0, 512, 320);
  c.fillStyle = '#7f9478'; c.beginPath(); c.ellipse(170, 250, 210, 120, 0.2, 0, 7); c.fill();
  c.fillStyle = '#a9b796'; c.beginPath(); c.ellipse(400, 290, 220, 110, -0.2, 0, 7); c.fill();
  c.fillStyle = '#eab676'; c.beginPath(); c.arc(360, 92, 34, 0, 7); c.fill();
}));

export function artTexture(seed: number): THREE.CanvasTexture {
  return paint(256, 340, (c) => {
    const r = rng(seed), tones = ['#8fa07f', '#6f8265', '#c98f6b', '#d8b98e', '#b9a08a'];
    c.fillStyle = '#f4ecdf'; c.fillRect(0, 0, 256, 340);
    for (let i = 0; i < 5; i++) { c.fillStyle = tones[i % tones.length]!; c.beginPath(); c.ellipse(60 + r() * 136, 90 + r() * 170, 26 + r() * 34, 34 + r() * 38, r() * 3, 0, 7); c.fill(); }
    c.strokeStyle = '#4c5344'; c.lineWidth = 3; c.beginPath(); c.moveTo(128, 320); c.bezierCurveTo(100, 220, 170, 190, 130, 60); c.stroke();
  });
}
export { rng };
