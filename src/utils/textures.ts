import * as THREE from 'three';

// Simplex/Perlin-style procedural 2D noise generator
function createNoise2D() {
  const perm = new Uint8Array(512);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const r = Math.floor(Math.random() * (i + 1));
    const temp = p[i];
    p[i] = p[r];
    p[r] = temp;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  return function noise(x: number, y: number): number {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);

    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);

    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];

    const grad = (hash: number, gx: number, gy: number) => {
      const h = hash & 3;
      const u_val = h < 2 ? gx : -gx;
      const v_val = h === 0 || h === 2 ? gy : -gy;
      return u_val + v_val;
    };

    const x1 = (1 - u) * grad(aa, xf, yf) + u * grad(ba, xf - 1, yf);
    const x2 = (1 - u) * grad(ab, xf, yf - 1) + u * grad(bb, xf - 1, yf - 1);
    return (1 - v) * x1 + v * x2;
  };
}

const noise = createNoise2D();

function fbm(x: number, y: number, octaves = 5): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise(x * freq, y * freq);
    freq *= 2.0;
    amp *= 0.5;
  }
  return val;
}

/**
 * High-Resolution Photorealistic Sigiriya Granite Cliff Texture
 * Captures vertical iron oxide streaks, orange-ochre lichen, dark weathered granite,
 * and lush green moss growing in crevices.
 */
export function createSigiriyaRockTexture(width = 1024, height = 1024): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;

      // Base granite noise with strong vertical stretch (typical of rainwater erosion on Sigiriya rock)
      const baseN = fbm(nx * 8, ny * 24, 6);
      const fineN = fbm(nx * 32, ny * 64, 4);
      const verticalStreak = Math.sin(nx * 20 + fbm(nx * 6, ny * 12, 3) * 4) * 0.5 + 0.5;

      // Rock strata colors:
      // Ochre/terracotta: [168, 104, 62]
      // Weathered dark granite: [82, 76, 72]
      // Mirror wall buff/tan: [195, 155, 110]
      // Crevice moss green: [58, 92, 44]

      let r = 110 + baseN * 60;
      let g = 88 + baseN * 45;
      let b = 70 + baseN * 35;

      // Add terracotta/ochre mineral stains
      if (verticalStreak > 0.4) {
        const factor = (verticalStreak - 0.4) * 1.6;
        r = r * (1 - factor) + 175 * factor;
        g = g * (1 - factor) + 112 * factor;
        b = b * (1 - factor) + 68 * factor;
      }

      // Add fine rocky grain
      r += fineN * 30;
      g += fineN * 26;
      b += fineN * 20;

      // Green moss in damp horizontal and lower crevices
      const mossVal = fbm(nx * 14 + 10, ny * 14 + 10, 4);
      if (mossVal > 0.15 && ny > 0.3) {
        const mossFactor = Math.min(1.0, (mossVal - 0.15) * 2.5);
        r = r * (1 - mossFactor) + 48 * mossFactor;
        g = g * ( mossFactor) + 105 * mossFactor;
        b = b * (1 - mossFactor) + 38 * mossFactor;
      }

      const idx = (y * width + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.floor(r)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.floor(g)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.floor(b)));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Normal Map for Granite Monolith
 */
export function createSigiriyaBumpTexture(width = 512, height = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const n1 = fbm(nx * 12, ny * 36, 5);
      const heightVal = Math.floor((n1 * 0.5 + 0.5) * 255);

      const idx = (y * width + x) * 4;
      data[idx] = heightVal;
      data[idx + 1] = heightVal;
      data[idx + 2] = heightVal;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Tropical Jungle Rainforest Canopy Texture
 */
export function createJungleTerrainTexture(width = 1024, height = 1024): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const n = fbm(nx * 20, ny * 20, 5);
      const detail = fbm(nx * 60, ny * 60, 3);

      // Deep vibrant Sri Lankan tropical forest green tones
      const r = Math.floor(28 + n * 24 + detail * 15);
      const g = Math.floor(75 + n * 48 + detail * 25);
      const b = Math.floor(22 + n * 18 + detail * 12);

      const idx = (y * width + x) * 4;
      data[idx] = Math.max(0, Math.min(255, r));
      data[idx + 1] = Math.max(0, Math.min(255, g));
      data[idx + 2] = Math.max(0, Math.min(255, b));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 12);
  return texture;
}

export function createBeachSandTexture(width = 512, height = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const ny = y / height;
      const broad = fbm(nx * 12, ny * 12, 3);
      const grain = fbm(nx * 95, ny * 95, 2);
      const index = (y * width + x) * 4;
      image.data[index] = Math.max(0, Math.min(255, 202 + broad * 13 + grain * 9));
      image.data[index + 1] = Math.max(0, Math.min(255, 177 + broad * 12 + grain * 9));
      image.data[index + 2] = Math.max(0, Math.min(255, 132 + broad * 10 + grain * 7));
      image.data[index + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  return texture;
}

/**
 * Water Garden Reflected Water Texture
 */
export function createWaterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const gradient = ctx.createLinearGradient(0, 0, 256, 256);
  gradient.addColorStop(0, '#1a433a');
  gradient.addColorStop(0.5, '#23584c');
  gradient.addColorStop(1, '#0e2b24');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle ripple circles
  ctx.strokeStyle = 'rgba(120, 200, 180, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const rx = Math.random() * 256;
    const ry = Math.random() * 256;
    const rad = 20 + Math.random() * 40;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  return texture;
}

/**
 * Summit Ruins Brickwork Texture (Terracotta ancient brick palace foundations)
 */
export function createAncientBrickTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8f4628';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#4a2617';
  ctx.lineWidth = 2;

  const rows = 16;
  const rowHeight = 256 / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * rowHeight;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();

    const cols = 8;
    const colWidth = 256 / cols;
    const offset = (r % 2) * (colWidth / 2);

    for (let c = 0; c <= cols; c++) {
      const x = c * colWidth + offset;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowHeight);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  return texture;
}
