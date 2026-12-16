import * as THREE from 'three';
import { SectorBiomePalette } from '../utils/sectorBiomes';

export type VisorMood =
  | 'idle'
  | 'happy'
  | 'excited'
  | 'shocked'
  | 'sleepy'
  | 'thinking'
  | 'moving'
  | 'jumping'
  | 'celebrating';

export type DeckMotif =
  | 'DEFAULT'
  | 'ELEVATED'
  | 'GOAL'
  | 'PORTAL'
  | 'CHARGER'
  | 'SWITCH'
  | 'SENSOR';

export interface PbrSurfaceMaps {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface PillarPbrMaps extends PbrSurfaceMaps {
  map: THREE.CanvasTexture;
}

/**
 * Deterministic pseudo-random helper so procedural textures never flicker or vary across renders.
 */
function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Converts a grayscale height canvas (luminance = height 0..255) into a tangent-space normal map.
 */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength = 2.4,
  wrap = false,
  maxAniso = 4
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');

  if (srcCtx && outCtx) {
    const src = srcCtx.getImageData(0, 0, w, h).data;
    const dstImg = outCtx.createImageData(w, h);
    const dst = dstImg.data;

    const sampleH = (px: number, py: number) => {
      const cx = wrap ? ((px % w) + w) % w : Math.max(0, Math.min(w - 1, px));
      const cy = wrap ? ((py % h) + h) % h : Math.max(0, Math.min(h - 1, py));
      return src[(cy * w + cx) * 4] / 255;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        // 3x3 Sobel gradient
        const tl = sampleH(x - 1, y - 1);
        const t = sampleH(x, y - 1);
        const tr = sampleH(x + 1, y - 1);
        const l = sampleH(x - 1, y);
        const r = sampleH(x + 1, y);
        const bl = sampleH(x - 1, y + 1);
        const b = sampleH(x, y + 1);
        const br = sampleH(x + 1, y + 1);

        const dX = tr + 2 * r + br - (tl + 2 * l + bl);
        const dY = bl + 2 * b + br - (tl + 2 * t + tr);

        let nx = -dX * strength;
        let ny = -dY * strength;
        let nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;

        const idx = (y * w + x) * 4;
        dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        dst[idx + 3] = 255;
      }
    }
    outCtx.putImageData(dstImg, 0, 0);
  }

  const tex = new THREE.CanvasTexture(outCanvas);
  // Data texture: keep NoColorSpace (linear)
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createSkyDomeTexture(
  biome: SectorBiomePalette,
  isNeon: boolean
): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 1. True deep-space void gradient (pitch cosmic indigo zenith -> subtle horizon starlight band)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (isNeon) {
      grad.addColorStop(0.0, '#01030A');
      grad.addColorStop(0.28, '#030818');
      grad.addColorStop(0.55, '#07112B');
      grad.addColorStop(0.76, '#0B1B3F');
      grad.addColorStop(0.92, '#060E24');
      grad.addColorStop(1.0, '#020510');
    } else {
      grad.addColorStop(0.0, '#020510');
      grad.addColorStop(0.3, '#050C22');
      grad.addColorStop(0.56, '#0A1738');
      grad.addColorStop(0.78, '#102452');
      grad.addColorStop(0.92, '#08122B');
      grad.addColorStop(1.0, '#030714');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Sweeping Milky Way galactic band angled across BOTH horizon & downward isometric hemisphere
    ctx.save();
    for (let i = 0; i < 54; i++) {
      const t = i / 54;
      const gx = t * w;
      const gy = h * 0.62 + Math.sin(t * Math.PI * 2 + 0.45) * 185;
      const r = 175 + hash2d(i, 4.1) * 155;

      const coreGlow = ctx.createRadialGradient(gx, gy, 10, gx, gy, r);
      const isWarmCore = Math.abs(t - 0.52) < 0.18;
      coreGlow.addColorStop(
        0,
        isWarmCore ? 'rgba(251, 191, 36, 0.115)' : 'rgba(56, 189, 248, 0.105)'
      );
      coreGlow.addColorStop(0.45, i % 2 === 0 ? biome.secondaryGlowRgba : 'rgba(99, 102, 241, 0.09)');
      coreGlow.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = coreGlow;
      ctx.fillRect(gx - r, gy - r, r * 2, r * 2);

      // Wrap across seam
      if (gx - r < 0) {
        ctx.save();
        ctx.translate(w, 0);
        ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
        ctx.restore();
      } else if (gx + r > w) {
        ctx.save();
        ctx.translate(-w, 0);
        ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
        ctx.restore();
      }
    }

    // Subtle dark interstellar dust rifts along the galactic plane
    for (let i = 0; i < 32; i++) {
      const t = (i + 0.5) / 32;
      const dx = t * w;
      const dy = h * 0.62 + Math.sin(t * Math.PI * 2 + 0.45) * 185 + (hash2d(i, 9.4) - 0.5) * 52;
      const dr = 55 + hash2d(i, 12.2) * 80;
      const dust = ctx.createRadialGradient(dx, dy, 4, dx, dy, dr);
      dust.addColorStop(0, 'rgba(1, 3, 10, 0.48)');
      dust.addColorStop(1, 'rgba(1, 3, 10, 0)');
      ctx.fillStyle = dust;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Soft calm sector-tinted nebula backdrop
    const nebSpots: [number, number, number, string, string][] = [
      [w * 0.72, h * 0.64, 380, biome.primaryGlowRgba, 'rgba(2, 6, 23, 0)'],
      [w * 0.24, h * 0.72, 340, biome.secondaryGlowRgba, 'rgba(2, 6, 23, 0)'],
      [w * 0.52, h * 0.56, 320, 'rgba(14, 165, 233, 0.08)', 'rgba(2, 6, 23, 0)'],
    ];
    for (const [nx, ny, nr, c0, c1] of nebSpots) {
      const ng = ctx.createRadialGradient(nx, ny, 14, nx, ny, nr);
      ng.addColorStop(0, c0);
      ng.addColorStop(1, c1);
      ctx.save();
      ctx.globalAlpha = 0.54;
      ctx.fillStyle = ng;
      ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
      ctx.restore();
    }

    // 4. Multi-spectral pinpoint stars (cool blue, pure white, warm gold/amber)
    const spectralColors = [
      '186, 230, 253', // O/B blue-white
      '248, 250, 252', // A/F crisp white
      '254, 240, 138', // G solar yellow-white
      '253, 186, 116', // K warm orange
    ];
    for (let i = 0; i < 1050; i++) {
      const sx = hash2d(i, 1.37) * w;
      const sy = hash2d(i, 7.91) * h;
      const sr = 0.45 + Math.pow(hash2d(i, 13.7), 2.3) * 1.55;
      const alpha = 0.25 + hash2d(i, 29.1) * 0.58;
      const col = spectralColors[i % spectralColors.length];
      ctx.fillStyle = `rgba(${col}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Crisp subtle 4-point diffraction spikes on 18 navigation stars
    for (let i = 0; i < 18; i++) {
      const sx = 80 + hash2d(i, 41.3) * (w - 160);
      const sy = 90 + hash2d(i, 53.7) * (h * 0.8);
      const len = 6 + hash2d(i, 61.9) * 7;
      const col = spectralColors[i % spectralColors.length];
      const halo = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, len * 0.85);
      halo.addColorStop(0, `rgba(${col}, 0.78)`);
      halo.addColorStop(0.3, `rgba(${col}, 0.22)`);
      halo.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx, sy, len * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(${col}, 0.48)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - len, sy);
      ctx.lineTo(sx + len, sy);
      ctx.moveTo(sx, sy - len);
      ctx.lineTo(sx, sy + len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export interface PlanetTextureBundle {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  cloudMap: THREE.CanvasTexture;
  nightMap: THREE.CanvasTexture;
}

export function createPlanetSurfaceMaps(maxAniso = 4): PlanetTextureBundle {
  const w = 1024;
  const h = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = w;
  heightCanvas.height = h;
  const hCtx = heightCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = w;
  cloudCanvas.height = h;
  const clCtx = cloudCanvas.getContext('2d')!;

  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = w;
  nightCanvas.height = h;
  const nCtx = nightCanvas.getContext('2d')!;
  nCtx.fillStyle = '#000000';
  nCtx.fillRect(0, 0, w, h);

  // 1. Deep oceanic bathymetry base
  const oceanGrad = cCtx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0.0, '#E2E8F0'); // North polar ice
  oceanGrad.addColorStop(0.09, '#0F4C81');
  oceanGrad.addColorStop(0.5, '#072F5F');
  oceanGrad.addColorStop(0.91, '#0F4C81');
  oceanGrad.addColorStop(1.0, '#E2E8F0'); // South polar ice
  cCtx.fillStyle = oceanGrad;
  cCtx.fillRect(0, 0, w, h);

  // Ocean height (low flat) & specular ocean roughness (smooth ~68/255)
  hCtx.fillStyle = 'rgb(70, 70, 70)';
  hCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = 'rgb(72, 72, 72)';
  rCtx.fillRect(0, 0, w, h);

  // 2. Continents with realistic shelves, biome strata, & mountain ridges
  const landMasses: [number, number, number, number, number, string][] = [
    [220, 200, 130, 72, 0.25, '#2E6F5E'],
    [340, 255, 95, 55, -0.2, '#3B7A57'],
    [565, 175, 155, 82, 0.14, '#2A6F62'],
    [685, 295, 118, 86, -0.35, '#8C6D46'], // arid highlands
    [845, 195, 96, 60, 0.28, '#3B7A57'],
    [115, 315, 84, 54, 0.45, '#4A7C59'],
    [450, 345, 78, 46, -0.25, '#786246'],
  ];

  // Coastal shallow shelf glow
  for (const [bx, by, rx, ry, rot] of landMasses) {
    cCtx.fillStyle = 'rgba(14, 165, 233, 0.34)';
    cCtx.beginPath();
    cCtx.ellipse(bx, by, rx * 1.18, ry * 1.18, rot, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Landmass polygons + irregular coastlines + mountain terrain relief + night city grids
  for (let m = 0; m < landMasses.length; m++) {
    const [bx, by, rx, ry, rot, baseColor] = landMasses[m];
    const drawIrregularContinent = (
      ctx: CanvasRenderingContext2D,
      scale: number,
      fill: string
    ) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.fillStyle = fill;
      ctx.beginPath();
      const pts = 28;
      for (let i = 0; i <= pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const wobble = 0.78 + 0.34 * hash2d(m * 31 + (i % pts), 3.7);
        const px = Math.cos(a) * rx * scale * wobble;
        const py = Math.sin(a) * ry * scale * wobble;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    drawIrregularContinent(cCtx, 1.0, baseColor);
    drawIrregularContinent(hCtx, 1.0, 'rgb(142, 142, 142)');
    drawIrregularContinent(rCtx, 1.0, 'rgb(212, 212, 212)'); // matte land

    // Interior highlands & snow-capped ridges
    drawIrregularContinent(cCtx, 0.52, '#8F7E62');
    drawIrregularContinent(hCtx, 0.52, 'rgb(198, 198, 198)');
    drawIrregularContinent(cCtx, 0.22, '#CBD5E1');
    drawIrregularContinent(hCtx, 0.22, 'rgb(240, 240, 240)');

    // Orbital city light clusters & transit filaments on continents
    for (let c = 0; c < 18; c++) {
      const ang = hash2d(m * 19 + c, 6.2) * Math.PI * 2;
      const dist = 0.2 + hash2d(m * 19 + c, 9.7) * 0.65;
      const lx = bx + Math.cos(ang + rot) * rx * dist;
      const ly = by + Math.sin(ang + rot) * ry * dist;
      const rad = 3 + hash2d(c, m * 3.1) * 6;
      const cityGlow = nCtx.createRadialGradient(lx, ly, 0.5, lx, ly, rad);
      cityGlow.addColorStop(0, c % 4 === 0 ? 'rgba(56, 189, 248, 0.95)' : 'rgba(251, 191, 36, 0.95)');
      cityGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      nCtx.fillStyle = cityGlow;
      nCtx.beginPath();
      nCtx.arc(lx, ly, rad, 0, Math.PI * 2);
      nCtx.fill();
    }
  }

  // Polar ice caps in height/roughness too
  cCtx.fillStyle = '#F1F5F9';
  cCtx.fillRect(0, 0, w, 34);
  cCtx.fillRect(0, h - 34, w, 34);
  rCtx.fillStyle = 'rgb(165, 165, 165)';
  rCtx.fillRect(0, 0, w, 34);
  rCtx.fillRect(0, h - 34, w, 34);

  // 3. Independent atmospheric cloud deck texture (transparent alpha + crisp cyclone wisps)
  clCtx.clearRect(0, 0, w, h);
  for (let i = 0; i < 65; i++) {
    const cx = hash2d(i, 11.1) * w;
    const cy = 42 + hash2d(i, 23.7) * (h - 84);
    const rw = 46 + hash2d(i, 31.3) * 110;
    const rh = 7 + hash2d(i, 43.9) * 16;
    const rot = (hash2d(i, 51.7) - 0.5) * 0.35;
    const cloudGrad = clCtx.createRadialGradient(0, 0, rw * 0.1, 0, 0, rw);
    cloudGrad.addColorStop(0, 'rgba(248, 250, 252, 0.82)');
    cloudGrad.addColorStop(0.55, 'rgba(226, 232, 240, 0.38)');
    cloudGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
    clCtx.save();
    clCtx.translate(cx, cy);
    clCtx.rotate(rot);
    clCtx.scale(1, rh / rw);
    clCtx.fillStyle = cloudGrad;
    clCtx.beginPath();
    clCtx.arc(0, 0, rw, 0, Math.PI * 2);
    clCtx.fill();
    clCtx.restore();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;
  map.needsUpdate = true;

  const normalMap = heightCanvasToNormalTexture(heightCanvas, 2.2, true, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAniso;
  roughnessMap.needsUpdate = true;

  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.wrapS = THREE.RepeatWrapping;
  cloudMap.anisotropy = maxAniso;
  cloudMap.needsUpdate = true;

  const nightMap = new THREE.CanvasTexture(nightCanvas);
  nightMap.colorSpace = THREE.SRGBColorSpace;
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.anisotropy = maxAniso;
  nightMap.needsUpdate = true;

  return { map, normalMap, roughnessMap, cloudMap, nightMap };
}

export function createPlanetTexture(): THREE.CanvasTexture {
  const { map, normalMap, roughnessMap, cloudMap, nightMap } = createPlanetSurfaceMaps(4);
  normalMap.dispose();
  roughnessMap.dispose();
  cloudMap.dispose();
  nightMap.dispose();
  return map;
}

export function createPlanetRingTexture(maxAniso = 4): THREE.CanvasTexture {
  const w = 1024;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 1D radial profile mapped u = 0 (inner edge) -> 1 (outer edge)
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0.0, 'rgba(148, 163, 184, 0)');
    grad.addColorStop(0.08, 'rgba(148, 163, 184, 0.12)');
    grad.addColorStop(0.18, 'rgba(203, 213, 225, 0.42)');
    grad.addColorStop(0.28, 'rgba(226, 232, 240, 0.58)');
    grad.addColorStop(0.34, 'rgba(186, 230, 253, 0.25)');
    grad.addColorStop(0.46, 'rgba(241, 245, 249, 0.68)');
    grad.addColorStop(0.54, 'rgba(203, 213, 225, 0.52)');
    // Sharp Cassini Division gap
    grad.addColorStop(0.57, 'rgba(15, 23, 42, 0.04)');
    grad.addColorStop(0.62, 'rgba(15, 23, 42, 0.05)');
    // Outer A-ring + Encke gap
    grad.addColorStop(0.65, 'rgba(226, 232, 240, 0.48)');
    grad.addColorStop(0.79, 'rgba(186, 230, 253, 0.36)');
    grad.addColorStop(0.83, 'rgba(15, 23, 42, 0.08)');
    grad.addColorStop(0.86, 'rgba(203, 213, 225, 0.32)');
    grad.addColorStop(0.95, 'rgba(148, 163, 184, 0.12)');
    grad.addColorStop(1.0, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Fine concentric micro-ringlets
    for (let x = 60; x < w - 40; x += 4) {
      const v = hash2d(x, 3.1);
      if (v > 0.62) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(v - 0.6) * 0.32})`;
        ctx.fillRect(x, 0, 2, h);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createMoonMaps(maxAniso = 4): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = w;
  heightCanvas.height = h;
  const hCtx = heightCanvas.getContext('2d')!;

  cCtx.fillStyle = '#94A3B8';
  cCtx.fillRect(0, 0, w, h);
  hCtx.fillStyle = 'rgb(145, 145, 145)';
  hCtx.fillRect(0, 0, w, h);

  // Dark basaltic lunar maria
  for (let i = 0; i < 14; i++) {
    const mx = hash2d(i, 2.1) * w;
    const my = 30 + hash2d(i, 5.7) * (h - 60);
    const mr = 24 + hash2d(i, 8.9) * 44;
    const g = cCtx.createRadialGradient(mx, my, 4, mx, my, mr);
    g.addColorStop(0, 'rgba(51, 65, 85, 0.72)');
    g.addColorStop(1, 'rgba(51, 65, 85, 0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(mx, my, mr, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Impact craters (rim + sunken bowl)
  for (let i = 0; i < 48; i++) {
    const cx = hash2d(i, 17.3) * w;
    const cy = 18 + hash2d(i, 21.7) * (h - 36);
    const cr = 5 + Math.pow(hash2d(i, 33.1), 1.8) * 18;

    cCtx.fillStyle = 'rgba(203, 213, 225, 0.35)';
    cCtx.beginPath();
    cCtx.arc(cx, cy, cr * 1.15, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.fillStyle = 'rgba(71, 85, 105, 0.55)';
    cCtx.beginPath();
    cCtx.arc(cx, cy, cr * 0.78, 0, Math.PI * 2);
    cCtx.fill();

    hCtx.fillStyle = 'rgb(205, 205, 205)';
    hCtx.beginPath();
    hCtx.arc(cx, cy, cr * 1.12, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.fillStyle = 'rgb(75, 75, 75)';
    hCtx.beginPath();
    hCtx.arc(cx, cy, cr * 0.75, 0, Math.PI * 2);
    hCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;
  map.needsUpdate = true;

  const normalMap = heightCanvasToNormalTexture(heightCanvas, 2.1, true, maxAniso);
  return { map, normalMap };
}

export function createAsteroidPbrMaps(maxAniso = 4): PillarPbrMaps {
  const w = 256;
  const h = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = w;
  heightCanvas.height = h;
  const hCtx = heightCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  cCtx.fillStyle = '#475569';
  cCtx.fillRect(0, 0, w, h);
  hCtx.fillStyle = 'rgb(140, 140, 140)';
  hCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = 'rgb(205, 205, 205)';
  rCtx.fillRect(0, 0, w, h);

  for (let i = 0; i < 42; i++) {
    const cx = hash2d(i, 4.3) * w;
    const cy = hash2d(i, 9.1) * h;
    const cr = 8 + hash2d(i, 15.7) * 24;
    cCtx.fillStyle = i % 3 === 0 ? 'rgba(30, 41, 59, 0.55)' : 'rgba(100, 116, 139, 0.4)';
    cCtx.beginPath();
    cCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    cCtx.fill();

    hCtx.fillStyle = 'rgb(192, 192, 192)';
    hCtx.beginPath();
    hCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.fillStyle = 'rgb(82, 82, 82)';
    hCtx.beginPath();
    hCtx.arc(cx, cy, cr * 0.65, 0, Math.PI * 2);
    hCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;
  map.needsUpdate = true;

  const normalMap = heightCanvasToNormalTexture(heightCanvas, 1.8, true, maxAniso);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAniso;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

export function createSolarPanelTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 256, 128);

    // Photovoltaic deep-cobalt cells with silver-gold busbars
    ctx.fillStyle = '#0C356A';
    for (let y = 8; y < 120; y += 28) {
      for (let x = 8; x < 248; x += 30) {
        ctx.fillRect(x, y, 26, 24);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.fillRect(x, y + 11, 26, 2);
        ctx.fillStyle = '#0C356A';
      }
    }
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 120);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createPlatformDeckTexture(
  baseHex: string,
  panelHex: string,
  rimHex: string,
  maxAniso = 4,
  motif: DeckMotif = 'DEFAULT'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 1. Clean chamfered outer alloy frame
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    const bevelGrad = ctx.createLinearGradient(0, 0, 512, 512);
    bevelGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
    bevelGrad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    bevelGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = bevelGrad;
    ctx.fillRect(0, 0, 512, 512);

    // 2. Dark recessed LED channel for strong rim separation
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.beginPath();
    ctx.roundRect(24, 24, 464, 464, 42);
    ctx.fill();

    // 3. Clean satin interior deck plate
    ctx.fillStyle = panelHex;
    ctx.beginPath();
    ctx.roundRect(48, 48, 416, 416, 30);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(48, 48, 416, 416, 30);
    ctx.clip();

    const innerGrad = ctx.createRadialGradient(256, 210, 20, 256, 256, 280);
    innerGrad.addColorStop(0, 'rgba(255,255,255,0.14)');
    innerGrad.addColorStop(0.7, 'rgba(0,0,0,0.04)');
    innerGrad.addColorStop(1, 'rgba(0,0,0,0.2)');
    ctx.fillStyle = innerGrad;
    ctx.fillRect(48, 48, 416, 416);

    // Subtle crisp inset panel border + high-clarity game tile motif
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(86, 86, 340, 340, 22);
    ctx.stroke();

    if (motif === 'ELEVATED') {
      // Crisp stepped corner ticks + subtle upward step chevron so elevated tiles read immediately
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      for (const [cx, cy, dx, dy] of [
        [106, 106, 40, 40],
        [406, 106, -40, 40],
        [106, 406, 40, -40],
        [406, 406, -40, -40],
      ] as [number, number, number, number][]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx, cy);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.42)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(212, 272);
      ctx.lineTo(256, 224);
      ctx.lineTo(300, 272);
      ctx.stroke();
    } else if (motif === 'GOAL') {
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(256, 256, 132, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(256, 256, 80, 0, Math.PI * 2);
      ctx.stroke();
      // Cardinal crosshair ticks
      for (const ang of [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]) {
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(ang) * 102, 256 + Math.sin(ang) * 102);
        ctx.lineTo(256 + Math.cos(ang) * 150, 256 + Math.sin(ang) * 150);
        ctx.stroke();
      }
    } else if (motif === 'PORTAL') {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(256, 256, 136, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(256, 256, 86, 0, Math.PI * 2);
      ctx.stroke();
    } else if (motif === 'CHARGER') {
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.beginPath();
      ctx.moveTo(272, 142);
      ctx.lineTo(208, 268);
      ctx.lineTo(258, 268);
      ctx.lineTo(240, 370);
      ctx.lineTo(304, 244);
      ctx.lineTo(254, 244);
      ctx.closePath();
      ctx.fill();
    } else if (motif === 'SWITCH') {
      ctx.strokeStyle = 'rgba(255,255,255,0.36)';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.roundRect(130, 130, 252, 252, 28);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.beginPath();
      ctx.moveTo(256, 198);
      ctx.lineTo(314, 256);
      ctx.lineTo(256, 314);
      ctx.lineTo(198, 256);
      ctx.closePath();
      ctx.fill();
    } else if (motif === 'SENSOR') {
      ctx.strokeStyle = 'rgba(255,255,255,0.44)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(256, 256, 86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.36)';
      ctx.beginPath();
      ctx.arc(256, 256, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. Crisp luminous perimeter LED rail (sharp, non-muddy)
    ctx.save();
    ctx.shadowColor = rimHex;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = rimHex;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.roundRect(36, 36, 440, 440, 36);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(36, 36, 440, 440, 36);
    ctx.stroke();
    ctx.restore();

    // 5. Precision corner bolts
    const corners: [number, number][] = [
      [68, 68],
      [444, 68],
      [68, 444],
      [444, 444],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.beginPath();
      ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates clean, low-noise normal + roughness maps for platform deck plates.
 */
export function createPlatformPbrMaps(maxAniso = 4): PbrSurfaceMaps {
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = 512;
  heightCanvas.height = 512;
  const hCtx = heightCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d');

  if (hCtx && rCtx) {
    hCtx.fillStyle = 'rgb(200, 200, 200)';
    hCtx.fillRect(0, 0, 512, 512);

    rCtx.fillStyle = 'rgb(96, 96, 96)';
    rCtx.fillRect(0, 0, 512, 512);

    // Recessed trench
    hCtx.fillStyle = 'rgb(92, 92, 92)';
    hCtx.beginPath();
    hCtx.roundRect(24, 24, 464, 464, 42);
    hCtx.fill();

    rCtx.fillStyle = 'rgb(48, 48, 48)';
    rCtx.beginPath();
    rCtx.roundRect(24, 24, 464, 464, 42);
    rCtx.fill();

    // Smooth satin center pad
    hCtx.fillStyle = 'rgb(176, 176, 176)';
    hCtx.beginPath();
    hCtx.roundRect(48, 48, 416, 416, 30);
    hCtx.fill();

    rCtx.fillStyle = 'rgb(156, 156, 156)';
    rCtx.beginPath();
    rCtx.roundRect(48, 48, 416, 416, 30);
    rCtx.fill();

    // Subtle inset panel bevel
    hCtx.strokeStyle = 'rgb(132, 132, 132)';
    hCtx.lineWidth = 3;
    hCtx.beginPath();
    hCtx.roundRect(86, 86, 340, 340, 22);
    hCtx.stroke();

    const corners: [number, number][] = [
      [68, 68],
      [444, 68],
      [68, 444],
      [444, 444],
    ];
    for (const [cx, cy] of corners) {
      hCtx.fillStyle = 'rgb(100, 100, 100)';
      hCtx.beginPath();
      hCtx.arc(cx, cy, 10, 0, Math.PI * 2);
      hCtx.fill();

      hCtx.fillStyle = 'rgb(225, 225, 225)';
      hCtx.beginPath();
      hCtx.arc(cx, cy, 6, 0, Math.PI * 2);
      hCtx.fill();
    }
  }

  const normalMap = heightCanvasToNormalTexture(heightCanvas, 1.25, false, maxAniso);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAniso;
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

/**
 * Generates clean architectural hull textures (albedo + subtle normal + roughness) for tile pillars.
 */
export function createPillarWallPbrMaps(maxAniso = 4): PillarPbrMaps {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 512;
  const cCtx = colorCanvas.getContext('2d');

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = 256;
  heightCanvas.height = 512;
  const hCtx = heightCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d');

  if (cCtx && hCtx && rCtx) {
    const aoGrad = cCtx.createLinearGradient(0, 0, 0, 512);
    aoGrad.addColorStop(0.0, '#273549');
    aoGrad.addColorStop(0.25, '#1E293B');
    aoGrad.addColorStop(0.75, '#131C31');
    aoGrad.addColorStop(1.0, '#0B1120');
    cCtx.fillStyle = aoGrad;
    cCtx.fillRect(0, 0, 256, 512);

    hCtx.fillStyle = 'rgb(170, 170, 170)';
    hCtx.fillRect(0, 0, 256, 512);

    rCtx.fillStyle = 'rgb(148, 148, 148)';
    rCtx.fillRect(0, 0, 256, 512);

    // Subtle top ambient-occlusion overhang shadow beneath the platform cap
    cCtx.fillStyle = 'rgba(2, 6, 23, 0.48)';
    cCtx.fillRect(0, 0, 256, 22);

    // Crisp vertical corner pilasters & architectural recessed bay panels
    cCtx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    cCtx.fillRect(0, 0, 18, 512);
    cCtx.fillRect(238, 0, 18, 512);

    hCtx.fillStyle = 'rgb(212, 212, 212)';
    hCtx.fillRect(0, 0, 18, 512);
    hCtx.fillRect(238, 0, 18, 512);

    for (let y = 76; y < 480; y += 96) {
      cCtx.fillStyle = 'rgba(2, 6, 23, 0.48)';
      cCtx.fillRect(18, y, 220, 6);
      cCtx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      cCtx.fillRect(18, y + 6, 220, 2);

      hCtx.fillStyle = 'rgb(104, 104, 104)';
      hCtx.fillRect(18, y, 220, 6);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;
  map.needsUpdate = true;

  const normalMap = heightCanvasToNormalTexture(heightCanvas, 1.15, false, maxAniso);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAniso;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

/**
 * Generates subtle seamless micro-brushed alloy normal + roughness maps for metallic trim.
 */
export function createBrushedMetalPbrMaps(maxAniso = 4): PbrSurfaceMaps {
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = 256;
  heightCanvas.height = 256;
  const hCtx = heightCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d');

  if (hCtx && rCtx) {
    hCtx.fillStyle = 'rgb(128,128,128)';
    hCtx.fillRect(0, 0, 256, 256);

    rCtx.fillStyle = 'rgb(100,100,100)';
    rCtx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y++) {
      const rowNoise = hash2d(y, 17.3);
      const hv = Math.round(123 + rowNoise * 10);
      const rv = Math.round(92 + rowNoise * 28);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(0, y, 256, 1);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(0, y, 256, 1);
    }
  }

  const normalMap = heightCanvasToNormalTexture(heightCanvas, 0.35, true, maxAniso);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAniso;
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

/**
 * Soft radial ambient occlusion / contact shadow texture for grounding robot, crates, and crystals.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0.0, 'rgba(2, 6, 20, 0.72)');
    grad.addColorStop(0.45, 'rgba(2, 6, 20, 0.42)');
    grad.addColorStop(0.78, 'rgba(2, 6, 20, 0.12)');
    grad.addColorStop(1.0, 'rgba(2, 6, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createHazardStripeTexture(
  active: boolean,
  maxAniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = active ? '#2A0A14' : '#1E293B';
    ctx.fillRect(0, 0, 512, 512);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(36, 36, 440, 440, 36);
    ctx.clip();

    ctx.fillStyle = active ? '#E11D48' : '#475569';
    for (let x = -512; x < 1024; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 48, 0);
      ctx.lineTo(x - 464, 512);
      ctx.lineTo(x - 512, 512);
      ctx.closePath();
      ctx.fill();
    }

    // Center recessed armored trench
    ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
    ctx.beginPath();
    ctx.roundRect(96, 96, 320, 320, 26);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = active ? '#FB7185' : '#64748B';
    ctx.shadowBlur = active ? 16 : 0;
    ctx.strokeStyle = active ? '#FB7185' : '#64748B';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.roundRect(40, 40, 432, 432, 38);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createVisorShellTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);

    // Sleek dark anodized outer bezel frame (rounded capsule pill silhouette)
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(12, 12, 488, 232, 108);
    ctx.fill();

    // Inner obsidian optical glass gradient with micro scan-grid
    const bg = ctx.createLinearGradient(0, 20, 0, 236);
    bg.addColorStop(0.0, '#020617');
    bg.addColorStop(0.45, '#0B1630');
    bg.addColorStop(1.0, '#020617');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(22, 22, 468, 212, 98);
    ctx.fill();

    // Subtle crisp inner bezel metallic sheen line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(22, 22, 468, 212, 98);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function drawVisorFaceCanvas(
  canvas: HTMLCanvasElement,
  mood: VisorMood,
  visorColor: string,
  isBlinking: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(w * 0.055, h * 0.1, w * 0.89, h * 0.8, h * 0.36);
  ctx.clip();

  // Subtle curved top visor glass sheen (gentle reflection without glare)
  const sheen = ctx.createLinearGradient(0, h * 0.1, 0, h * 0.38);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(w * 0.44, h * 0.21, w * 0.3, h * 0.085, -0.04, 0, Math.PI * 2);
  ctx.fill();

  const sx = w / 512;
  const sy = h / 256;
  ctx.scale(sx, sy);

  const lx = 178;
  const rx = 334;
  const cy = 132;

  const strokeNeon = (drawPaths: () => void, width: number) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = visorColor;
    ctx.shadowBlur = 9;
    ctx.strokeStyle = visorColor;
    ctx.lineWidth = width;
    drawPaths();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.28)';
    ctx.lineWidth = Math.max(3, width * 0.28);
    drawPaths();
    ctx.stroke();
    ctx.restore();
  };

  const fillNeon = (drawPaths: () => void) => {
    ctx.save();
    ctx.shadowColor = visorColor;
    ctx.shadowBlur = 9;
    ctx.fillStyle = visorColor;
    drawPaths();
    ctx.fill();
    ctx.restore();
  };

  if (isBlinking || mood === 'sleepy') {
    strokeNeon(() => {
      ctx.beginPath();
      ctx.arc(lx, cy + 4, 34, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.moveTo(rx + 34 * Math.cos(0.14 * Math.PI), cy + 4 + 34 * Math.sin(0.14 * Math.PI));
      ctx.arc(rx, cy + 4, 34, 0.14 * Math.PI, 0.86 * Math.PI);
    }, 15);
  } else if (mood === 'happy' || mood === 'celebrating') {
    ctx.fillStyle =
      mood === 'celebrating' ? 'rgba(244, 114, 182, 0.42)' : 'rgba(244, 114, 182, 0.25)';
    ctx.beginPath();
    ctx.ellipse(lx - 26, cy + 36, 20, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(rx + 26, cy + 36, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    strokeNeon(() => {
      ctx.beginPath();
      ctx.arc(lx, cy + 20, 38, Math.PI * 1.14, Math.PI * 1.86);
      ctx.moveTo(rx + 38 * Math.cos(Math.PI * 1.14), cy + 20 + 38 * Math.sin(Math.PI * 1.14));
      ctx.arc(rx, cy + 20, 38, Math.PI * 1.14, Math.PI * 1.86);
    }, 18);

    if (mood === 'celebrating') {
      strokeNeon(() => {
        ctx.beginPath();
        ctx.arc(256, cy + 32, 16, 0.15 * Math.PI, 0.85 * Math.PI);
      }, 9);
    }
  } else if (mood === 'excited') {
    strokeNeon(() => {
      ctx.beginPath();
      ctx.moveTo(lx - 28, cy - 26);
      ctx.lineTo(lx + 24, cy);
      ctx.lineTo(lx - 28, cy + 26);

      ctx.moveTo(rx + 28, cy - 26);
      ctx.lineTo(rx - 24, cy);
      ctx.lineTo(rx + 28, cy + 26);
    }, 17);
  } else if (mood === 'shocked') {
    fillNeon(() => {
      ctx.beginPath();
      ctx.ellipse(lx, cy - 6, 30, 38, 0, 0, Math.PI * 2);
      ctx.ellipse(rx, cy - 6, 30, 38, 0, 0, Math.PI * 2);
    });
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.arc(lx - 10, cy - 20, 8, 0, Math.PI * 2);
    ctx.arc(rx - 10, cy - 20, 8, 0, Math.PI * 2);
    ctx.fill();

    strokeNeon(() => {
      ctx.beginPath();
      ctx.ellipse(256, cy + 44, 14, 16, 0, 0, Math.PI * 2);
    }, 9);
  } else if (mood === 'thinking') {
    fillNeon(() => {
      ctx.beginPath();
      ctx.ellipse(lx, cy - 12, 24, 30, 0, 0, Math.PI * 2);
      ctx.ellipse(rx, cy - 10, 24, 24, 0, 0, Math.PI * 2);
    });
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(lx - 8, cy - 22, 7.5, 0, Math.PI * 2);
    ctx.arc(rx - 8, cy - 20, 7.5, 0, Math.PI * 2);
    ctx.fill();

    strokeNeon(() => {
      ctx.beginPath();
      ctx.arc(rx, cy - 34, 26, Math.PI * 1.15, Math.PI * 1.85);
      ctx.moveTo(lx - 22, cy - 46);
      ctx.lineTo(lx + 18, cy - 52);
    }, 8);

    strokeNeon(() => {
      ctx.beginPath();
      ctx.moveTo(234, cy + 38);
      ctx.quadraticCurveTo(246, cy + 32, 256, cy + 38);
      ctx.quadraticCurveTo(266, cy + 44, 278, cy + 36);
    }, 8);
  } else {
    fillNeon(() => {
      ctx.beginPath();
      ctx.roundRect(lx - 26, cy - 34, 52, 66, 26);
      ctx.roundRect(rx - 26, cy - 34, 52, 66, 26);
    });

    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.arc(lx - 9, cy - 15, 8.5, 0, Math.PI * 2);
    ctx.arc(rx - 9, cy - 15, 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(lx + 9, cy + 14, 4.5, 0, Math.PI * 2);
    ctx.arc(rx + 9, cy + 14, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function createHoloRibbonTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.1, 'rgba(255,255,255,0.95)');
  hGrad.addColorStop(0.2, 'rgba(255,255,255,0.42)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,0.52)');
  hGrad.addColorStop(0.8, 'rgba(255,255,255,0.42)');
  hGrad.addColorStop(0.9, 'rgba(255,255,255,0.95)');
  hGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const cy of [32, 96]) {
    ctx.beginPath();
    ctx.moveTo(30, cy - 16);
    ctx.lineTo(64, cy + 12);
    ctx.lineTo(98, cy - 16);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createHoloChevronTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.save();
  ctx.shadowColor = 'rgba(255,255,255,0.95)';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = 'rgba(255,255,255,1)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(26, 32);
  ctx.lineTo(64, 70);
  ctx.lineTo(102, 32);
  ctx.stroke();

  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(34, 66);
  ctx.lineTo(64, 98);
  ctx.lineTo(94, 66);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates seamless tiled PBR albedo, normal, and roughness maps for the Starship flight deck plating.
 */
export function createStarshipDeckPbrMaps(maxAniso = 4): PillarPbrMaps {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const cCtx = colorCanvas.getContext('2d');

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = 512;
  heightCanvas.height = 512;
  const hCtx = heightCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d');

  if (cCtx && hCtx && rCtx) {
    // Base titanium deck plating
    cCtx.fillStyle = '#253145';
    cCtx.fillRect(0, 0, 512, 512);

    hCtx.fillStyle = 'rgb(185, 185, 185)';
    hCtx.fillRect(0, 0, 512, 512);

    rCtx.fillStyle = 'rgb(108, 108, 108)';
    rCtx.fillRect(0, 0, 512, 512);

    // Subtle micro-brushed directional grain across panels
    for (let y = 0; y < 512; y += 2) {
      const n = hash2d(y, 31.7);
      cCtx.fillStyle = n > 0.5 ? 'rgba(255,255,255,0.018)' : 'rgba(2,6,23,0.025)';
      cCtx.fillRect(0, y, 512, 1);
      const rv = Math.round(98 + n * 28);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(0, y, 512, 2);
    }

    // 2x2 chamfered modular aerospace hull tiles
    const panels: [number, number, number, number, string][] = [
      [8, 8, 240, 240, '#2B394F'],
      [264, 8, 240, 240, '#27344A'],
      [8, 264, 240, 240, '#27344A'],
      [264, 264, 240, 240, '#2E3D55'],
    ];

    for (const [px, py, pw, ph, fill] of panels) {
      // Recessed bevel groove outer shadow
      cCtx.fillStyle = '#111827';
      cCtx.fillRect(px - 6, py - 6, pw + 12, ph + 12);
      hCtx.fillStyle = 'rgb(76, 76, 76)';
      hCtx.fillRect(px - 6, py - 6, pw + 12, ph + 12);
      rCtx.fillStyle = 'rgb(175, 175, 175)';
      rCtx.fillRect(px - 6, py - 6, pw + 12, ph + 12);

      // Raised brushed panel face
      cCtx.fillStyle = fill;
      cCtx.fillRect(px, py, pw, ph);
      hCtx.fillStyle = 'rgb(198, 198, 198)';
      hCtx.fillRect(px, py, pw, ph);

      // Fine specular edge highlight along top/left chamfer
      cCtx.fillStyle = 'rgba(226, 232, 240, 0.12)';
      cCtx.fillRect(px, py, pw, 2);
      cCtx.fillRect(px, py, 2, ph);

      // Subtle inner service hatch seam
      cCtx.strokeStyle = 'rgba(15, 23, 42, 0.46)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(px + 34, py + 34, pw - 68, ph - 68);
      hCtx.strokeStyle = 'rgb(138, 138, 138)';
      hCtx.lineWidth = 2;
      hCtx.strokeRect(px + 34, py + 34, pw - 68, ph - 68);

      // Precision aerospace corner fasteners
      const bolts: [number, number][] = [
        [px + 14, py + 14],
        [px + pw - 14, py + 14],
        [px + 14, py + ph - 14],
        [px + pw - 14, py + ph - 14],
      ];
      for (const [bx, by] of bolts) {
        cCtx.fillStyle = 'rgba(15, 23, 42, 0.65)';
        cCtx.beginPath();
        cCtx.arc(bx, by, 4, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.fillStyle = 'rgba(203, 213, 225, 0.45)';
        cCtx.beginPath();
        cCtx.arc(bx, by, 2.2, 0, Math.PI * 2);
        cCtx.fill();

        hCtx.fillStyle = 'rgb(232, 232, 232)';
        hCtx.beginPath();
        hCtx.arc(bx, by, 3, 0, Math.PI * 2);
        hCtx.fill();
      }
    }

    // Subtle recessed deck vent grate strip along center seam
    cCtx.fillStyle = '#0F172A';
    cCtx.fillRect(192, 248, 128, 16);
    hCtx.fillStyle = 'rgb(62, 62, 62)';
    hCtx.fillRect(192, 248, 128, 16);
    for (let x = 200; x < 316; x += 12) {
      cCtx.fillStyle = '#475569';
      cCtx.fillRect(x, 250, 6, 12);
      hCtx.fillStyle = 'rgb(155, 155, 155)';
      hCtx.fillRect(x, 250, 6, 12);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;
  map.needsUpdate = true;

  const normalMap = heightCanvasToNormalTexture(heightCanvas, 1.35, true, maxAniso);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAniso;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

export function createBridgeConsoleTexture(
  accentHex = '#38bdf8',
  maxAniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Deep matte glass console backing (eye-friendly low glare)
    ctx.fillStyle = '#071020';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle diagnostic grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.lineWidth = 1;
    for (let x = 24; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, 244);
      ctx.stroke();
    }
    for (let y = 24; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(500, y);
      ctx.stroke();
    }

    // Outer telemetry frame
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 492, 236);

    // Left: Orbital Navigation Radar
    const rx = 96;
    const ry = 128;
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    [28, 50, 70].forEach((rad) => {
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(rx - 74, ry);
    ctx.lineTo(rx + 74, ry);
    ctx.moveTo(rx, ry - 74);
    ctx.lineTo(rx, ry + 74);
    ctx.stroke();

    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(rx + 26, ry - 20, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(rx - 36, ry + 28, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Center: Trajectory Sine Curve & System Status Bars
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 196; x <= 332; x += 6) {
      const t = (x - 196) / 136;
      const py = 92 + Math.sin(t * Math.PI * 3.2) * 24;
      if (x === 196) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();

    const barColors = ['#38BDF8', '#22D3EE', '#34D399', '#FBBF24', '#38BDF8'];
    const barHeights = [52, 68, 44, 60, 38];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(200 + i * 26, 146, 18, 72);
      ctx.fillStyle = barColors[i];
      ctx.globalAlpha = 0.65;
      ctx.fillRect(200 + i * 26, 218 - barHeights[i], 18, barHeights[i]);
    }

    // Right: Hull Shield & Thruster Telemetry Bars
    ctx.globalAlpha = 0.7;
    const widths = [110, 86, 122, 94, 72];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
      ctx.fillRect(356, 36 + i * 38, 128, 16);
      ctx.fillStyle = i === 3 ? '#F59E0B' : accentHex;
      ctx.fillRect(356, 36 + i * 38, widths[i], 16);
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

