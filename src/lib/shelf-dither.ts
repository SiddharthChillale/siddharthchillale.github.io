// Ordered dithering for the bookshelf. Titles on spines are real text laid over
// a dithered field; covers keep their lettering and linework sharp.

/** Size of one dither dot, in CSS pixels. */
const DOT = 2;

/** 2x2 and 8x8 Bayer thresholds, the same crosshatch as the page's scenes. */
const b2 = (x: number, y: number) => (x / 2 + y * y * 0.75) % 1;
const threshold = (x: number, y: number) =>
  b2(Math.floor(x / 4), Math.floor(y / 4)) / 16 +
  b2(Math.floor(x / 2), Math.floor(y / 2)) / 4 +
  b2(x, y) +
  1 / 128;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);

function canvas(width: number, height: number) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element;
}

/**
 * A flat colour in three pigments. `shade(u, v)` runs from -1 (dark) to 1
 * (light) across the face, and the dots carry the gradation.
 */
export function field(
  width: number,
  height: number,
  colour: string,
  shade: (u: number, v: number) => number,
) {
  const out = canvas(Math.max(2, Math.round(width / DOT)), Math.max(2, Math.round(height / DOT)));
  const ctx = out.getContext('2d')!;
  const image = ctx.createImageData(out.width, out.height);
  const base = rgb(colour);
  const dark = mix(base, [0, 0, 0], 0.34);
  const light = mix(base, [255, 255, 255], 0.24);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const s = shade((x + 0.5) / out.width, (y + 0.5) / out.height);
      const pigment = Math.abs(s) > threshold(x, y) ? (s > 0 ? light : dark) : base;
      const i = (y * out.width + x) * 4;
      image.data.set(pigment, i);
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return out;
}

/** The picture drawn at a given size, and its pixels. */
function sample(image: HTMLImageElement, width: number, height: number) {
  const out = canvas(width, height);
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, width, height);
  return { out, ctx, pixels: ctx.getImageData(0, 0, width, height) };
}

/**
 * Marks strong edges (lettering, linework) and everything within `reach` pixels
 * of one.
 */
function detail(data: Uint8ClampedArray, width: number, height: number, reach: number) {
  const lum = new Float32Array(width * height);
  for (let p = 0; p < lum.length; p++) {
    lum[p] = 0.3 * data[p * 4] + 0.59 * data[p * 4 + 1] + 0.11 * data[p * 4 + 2];
  }
  // A summed-area table of edge pixels, so each lookup is constant time.
  const stride = width + 1;
  const sum = new Int32Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let run = 0;
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const inner = x > 0 && y > 0 && x < width - 1 && y < height - 1;
      if (inner && Math.abs(lum[p + 1] - lum[p - 1]) + Math.abs(lum[p + width] - lum[p - width]) > 44) {
        run++;
      }
      sum[(y + 1) * stride + x + 1] = sum[y * stride + x + 1] + run;
    }
  }
  return (x: number, y: number) => {
    const left = Math.max(0, x - reach);
    const right = Math.min(width, x + reach + 1);
    const top = Math.max(0, y - reach) * stride;
    const bottom = Math.min(height, y + reach + 1) * stride;
    return sum[bottom + right] - sum[top + right] - sum[bottom + left] + sum[top + left] > 0;
  };
}

/** A front cover at `width` x `height` CSS px: grain on the art, detail kept. */
export function ditherCover(image: HTMLImageElement, width: number, height: number) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(width * dpr);
  const h = Math.round(height * dpr);
  const full = sample(image, w, h);
  const sw = Math.max(2, Math.round(width / DOT));
  const sh = Math.max(2, Math.round(height / DOT));
  const low = sample(image, sw, sh).pixels.data;

  // Step the lightness only, so the grain never shifts a hue.
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const i = (y * sw + x) * 4;
      const lum = 0.3 * low[i] + 0.59 * low[i + 1] + 0.11 * low[i + 2];
      const step = (Math.floor((lum / 255) * 4 + threshold(x, y)) * 63.75 - lum) * 0.8;
      for (let k = 0; k < 3; k++) low[i + k] = low[i + k] + step;
    }
  }

  const data = full.pixels.data;
  const sharp = detail(data, w, h, Math.round(4 * dpr));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (sharp(x, y)) continue;
      const i = (y * w + x) * 4;
      const j = (Math.floor((y * sh) / h) * sw + Math.floor((x * sw) / w)) * 4;
      data[i] = low[j];
      data[i + 1] = low[j + 1];
      data[i + 2] = low[j + 2];
    }
  }
  full.ctx.putImageData(full.pixels, 0, 0);
  return full.out;
}
