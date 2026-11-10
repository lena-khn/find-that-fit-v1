const LANCZOS_A = 3;

function clampByte(value) {
  return value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
}

function lanczos(x) {
  const distance = Math.abs(x);
  if (distance >= LANCZOS_A) return 0;
  if (distance < 1e-8) return 1;
  const pix = Math.PI * distance;
  return (LANCZOS_A * Math.sin(pix / LANCZOS_A) * Math.sin(pix)) / (pix * pix);
}

export function rotate90(image) {
  const { data, width, height, channels } = image;
  const nextWidth = height;
  const next = new Uint8Array(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const nx = height - 1 - y;
      const ny = x;
      const src = (y * width + x) * channels;
      const dst = (ny * nextWidth + nx) * channels;
      for (let channel = 0; channel < channels; channel += 1) next[dst + channel] = data[src + channel];
    }
  }
  return { data: next, width: nextWidth, height: width, channels };
}

export function rotate180(image) {
  return rotate90(rotate90(image));
}

export function rotate270(image) {
  return rotate90(rotate180(image));
}

export function rotateRightAngle(image, degrees) {
  const turns = Math.round((((degrees % 360) + 360) % 360) / 90) % 4;
  if (turns === 1) return rotate90(image);
  if (turns === 2) return rotate180(image);
  if (turns === 3) return rotate270(image);
  return image;
}

export function flipHorizontal(image) {
  const { data, width, height, channels } = image;
  const next = new Uint8Array(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const src = (y * width + x) * channels;
      const dst = (y * width + (width - 1 - x)) * channels;
      for (let channel = 0; channel < channels; channel += 1) next[dst + channel] = data[src + channel];
    }
  }
  return { data: next, width, height, channels };
}

/** Rotate about the centre with Lanczos3 and expand the canvas. Empty corners stay 0. */
export function rotateLanczos(image, degrees) {
  const { data, width, height, channels } = image;
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const boundWidth = Math.max(1, Math.ceil(Math.abs(width * cos) + Math.abs(height * sin) - 1e-9));
  const boundHeight = Math.max(1, Math.ceil(Math.abs(width * sin) + Math.abs(height * cos) - 1e-9));
  const next = new Uint8Array(boundWidth * boundHeight * channels);
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  const ocx = (boundWidth - 1) / 2;
  const ocy = (boundHeight - 1) / 2;
  for (let y = 0; y < boundHeight; y += 1) {
    for (let x = 0; x < boundWidth; x += 1) {
      const dx = x - ocx;
      const dy = y - ocy;
      const sx = cos * dx + sin * dy + cx;
      const sy = -sin * dx + cos * dy + cy;
      const dst = (y * boundWidth + x) * channels;
      for (let channel = 0; channel < channels; channel += 1) {
        next[dst + channel] = sample(data, width, height, channels, sx, sy, channel);
      }
    }
  }
  return { data: next, width: boundWidth, height: boundHeight, channels };
}

function sample(data, width, height, channels, sx, sy, channel) {
  const x0 = Math.floor(sx);
  const y0 = Math.floor(sy);
  let total = 0;
  let weight = 0;
  for (let yy = y0 - LANCZOS_A + 1; yy <= y0 + LANCZOS_A; yy += 1) {
    if (yy < 0 || yy >= height) continue;
    const wy = lanczos(sy - yy);
    if (wy === 0) continue;
    for (let xx = x0 - LANCZOS_A + 1; xx <= x0 + LANCZOS_A; xx += 1) {
      if (xx < 0 || xx >= width) continue;
      const wx = lanczos(sx - xx);
      if (wx === 0) continue;
      const w = wx * wy;
      total += data[(yy * width + xx) * channels + channel] * w;
      weight += w;
    }
  }
  if (weight === 0) return 0;
  return clampByte(total / weight);
}

export function extractRect(image, rect) {
  const { data, width, channels } = image;
  const next = new Uint8Array(rect.width * rect.height * channels);
  for (let y = 0; y < rect.height; y += 1) {
    const src = ((rect.top + y) * width + rect.left) * channels;
    next.set(data.subarray(src, src + rect.width * channels), y * rect.width * channels);
  }
  return { data: next, width: rect.width, height: rect.height, channels };
}

/** Light bilateral filter. Radius 1 keeps clothing texture and removes fine grain. */
export function bilateral(image) {
  const { data, width, height, channels } = image;
  const radius = 1;
  const sigmaS = 1;
  const sigmaR = 18;
  const spatial = 2 * sigmaS * sigmaS;
  const range = 2 * sigmaR * sigmaR;
  const next = new Uint8Array(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const center = (y * width + x) * channels;
      let wr = 0;
      let wg = 0;
      let wb = 0;
      let wsum = 0;
      for (let dy = -radius; dy <= radius; dy += 1) {
        const yy = Math.max(0, Math.min(height - 1, y + dy));
        for (let dx = -radius; dx <= radius; dx += 1) {
          const xx = Math.max(0, Math.min(width - 1, x + dx));
          const index = (yy * width + xx) * channels;
          const dr = data[index] - data[center];
          const dg = data[index + 1] - data[center + 1];
          const db = data[index + 2] - data[center + 2];
          const weight = Math.exp(-(dx * dx + dy * dy) / spatial - (dr * dr + dg * dg + db * db) / range);
          wr += data[index] * weight;
          wg += data[index + 1] * weight;
          wb += data[index + 2] * weight;
          wsum += weight;
        }
      }
      const dst = center;
      next[dst] = clampByte(wr / wsum);
      next[dst + 1] = clampByte(wg / wsum);
      next[dst + 2] = clampByte(wb / wsum);
    }
  }
  return { data: next, width, height, channels };
}

function luma(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Stretch the 1st–99th percentile of luminance. RGB is scaled together, so hue stays put. */
export function autoLevelsLuma(image) {
  const { data, width, height, channels } = image;
  const histogram = new Uint32Array(256);
  const count = width * height;
  for (let index = 0; index < count; index += 1) {
    const offset = index * channels;
    histogram[clampByte(luma(data[offset], data[offset + 1], data[offset + 2]))] += 1;
  }
  const lowCount = Math.max(0, Math.floor(count * 0.01));
  const highCount = Math.max(lowCount, Math.ceil(count * 0.99) - 1);
  let seen = 0;
  let low = 0;
  let high = 255;
  let foundLow = false;
  for (let value = 0; value < 256; value += 1) {
    seen += histogram[value];
    if (!foundLow && seen > lowCount) {
      low = value;
      foundLow = true;
    }
    if (seen > highCount) {
      high = value;
      break;
    }
  }
  if (high <= low) return image;
  const span = high - low;
  const next = new Uint8Array(data);
  for (let index = 0; index < count; index += 1) {
    const offset = index * channels;
    const y = luma(data[offset], data[offset + 1], data[offset + 2]);
    if (y < 1) continue;
    const stretched = Math.max(0, Math.min(255, ((y - low) / span) * 255));
    const scale = stretched / y;
    next[offset] = clampByte(data[offset] * scale);
    next[offset + 1] = clampByte(data[offset + 1] * scale);
    next[offset + 2] = clampByte(data[offset + 2] * scale);
  }
  return { data: next, width, height, channels };
}

function srgbToLinear(value) {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(value) {
  const channel = value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return clampByte(channel * 255);
}

function pivot(value) {
  return value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116;
}

function rgbToLab(r, g, b) {
  const R = srgbToLinear(r);
  const G = srgbToLinear(g);
  const B = srgbToLinear(b);
  const x = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047;
  const y = R * 0.2126729 + G * 0.7151522 + B * 0.072175;
  const z = (R * 0.0193339 + G * 0.119192 + B * 0.9503041) / 1.08883;
  const fx = pivot(x);
  const fy = pivot(y);
  const fz = pivot(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function labToRgb(l, a, b) {
  const fy = (l + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const transform = (value) => {
    const cubed = value ** 3;
    return cubed > 0.008856 ? cubed : (value - 16 / 116) / 7.787;
  };
  const x = transform(fx) * 0.95047;
  const y = transform(fy);
  const z = transform(fz) * 1.08883;
  const R = x * 3.2404542 + y * -1.5371385 + z * -0.4985314;
  const G = x * -0.969266 + y * 1.8760108 + z * 0.041556;
  const B = x * 0.0556434 + y * -0.2040259 + z * 1.0572252;
  return [linearToSrgb(R), linearToSrgb(G), linearToSrgb(B)];
}

/** CLAHE on the L channel only. Clip limit 2.0, 8×8 tiles. a/b are left alone. */
export function claheL(image) {
  const { data, width, height, channels } = image;
  const tiles = 8;
  const bins = 256;
  const tileWidth = Math.ceil(width / tiles);
  const tileHeight = Math.ceil(height / tiles);
  const light = new Float32Array(width * height);
  const chromaA = new Float32Array(width * height);
  const chromaB = new Float32Array(width * height);
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * channels;
    const lab = rgbToLab(data[offset], data[offset + 1], data[offset + 2]);
    light[index] = lab[0];
    chromaA[index] = lab[1];
    chromaB[index] = lab[2];
  }
  const maps = [];
  for (let tileY = 0; tileY < tiles; tileY += 1) {
    for (let tileX = 0; tileX < tiles; tileX += 1) {
      maps.push(tileCdf(light, width, height, tileX, tileY, tileWidth, tileHeight, bins));
    }
  }
  const next = new Uint8Array(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const tx = Math.max(0, Math.min(tiles - 1, (x / tileWidth) - 0.5));
      const ty = Math.max(0, Math.min(tiles - 1, (y / tileHeight) - 0.5));
      const x0 = Math.floor(tx);
      const y0 = Math.floor(ty);
      const x1 = Math.min(tiles - 1, x0 + 1);
      const y1 = Math.min(tiles - 1, y0 + 1);
      const fx = tx - x0;
      const fy = ty - y0;
      const bin = Math.max(0, Math.min(bins - 1, Math.round((light[y * width + x] / 100) * (bins - 1))));
      const l00 = maps[y0 * tiles + x0][bin];
      const l10 = maps[y0 * tiles + x1][bin];
      const l01 = maps[y1 * tiles + x0][bin];
      const l11 = maps[y1 * tiles + x1][bin];
      const l = l00 * (1 - fx) * (1 - fy) + l10 * fx * (1 - fy) + l01 * (1 - fx) * fy + l11 * fx * fy;
      const rgb = labToRgb(l, chromaA[y * width + x], chromaB[y * width + x]);
      const offset = (y * width + x) * channels;
      next[offset] = rgb[0];
      next[offset + 1] = rgb[1];
      next[offset + 2] = rgb[2];
    }
  }
  return { data: next, width, height, channels };
}

function tileCdf(light, width, height, tileX, tileY, tileWidth, tileHeight, bins) {
  const histogram = new Float64Array(bins);
  const xStart = tileX * tileWidth;
  const yStart = tileY * tileHeight;
  const xEnd = Math.min(width, xStart + tileWidth);
  const yEnd = Math.min(height, yStart + tileHeight);
  let total = 0;
  for (let y = yStart; y < yEnd; y += 1) {
    for (let x = xStart; x < xEnd; x += 1) {
      const bin = Math.max(0, Math.min(bins - 1, Math.round((light[y * width + x] / 100) * (bins - 1))));
      histogram[bin] += 1;
      total += 1;
    }
  }
  if (total === 0) {
    const identity = new Float64Array(bins);
    for (let bin = 0; bin < bins; bin += 1) identity[bin] = (bin / (bins - 1)) * 100;
    return identity;
  }
  const clip = Math.max(1, (2 * total) / bins);
  let excess = 0;
  for (let bin = 0; bin < bins; bin += 1) {
    if (histogram[bin] > clip) {
      excess += histogram[bin] - clip;
      histogram[bin] = clip;
    }
  }
  const share = excess / bins;
  for (let bin = 0; bin < bins; bin += 1) histogram[bin] += share;
  const cdf = new Float64Array(bins);
  let sum = 0;
  for (let bin = 0; bin < bins; bin += 1) {
    sum += histogram[bin];
    cdf[bin] = (sum / total) * 100;
  }
  return cdf;
}

/** Unsharp mask, radius ~1, amount 0.5. */
export function unsharp(image) {
  const { data, width, height, channels } = image;
  const blurred = boxBlur(image);
  const next = new Uint8Array(data.length);
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * channels;
    for (let channel = 0; channel < 3; channel += 1) {
      const center = data[offset + channel];
      const soft = blurred.data[offset + channel];
      next[offset + channel] = clampByte(center + (center - soft) * 0.5);
    }
  }
  return { data: next, width, height, channels };
}

function boxBlur(image) {
  const { data, width, height, channels } = image;
  const next = new Uint8Array(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        const yy = Math.max(0, Math.min(height - 1, y + dy));
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = Math.max(0, Math.min(width - 1, x + dx));
          const offset = (yy * width + xx) * channels;
          r += data[offset];
          g += data[offset + 1];
          b += data[offset + 2];
          count += 1;
        }
      }
      const dst = (y * width + x) * channels;
      next[dst] = clampByte(r / count);
      next[dst + 1] = clampByte(g / count);
      next[dst + 2] = clampByte(b / count);
    }
  }
  return { data: next, width, height, channels };
}

/** Saturation boost capped at +8%. Grey stays grey, so hue does not move. */
export function saturate(image, amount = 0.08) {
  const gain = Math.max(0, Math.min(0.08, amount));
  const { data, width, height, channels } = image;
  const next = new Uint8Array(data);
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * channels;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const average = (r + g + b) / 3;
    next[offset] = clampByte(average + (r - average) * (1 + gain));
    next[offset + 1] = clampByte(average + (g - average) * (1 + gain));
    next[offset + 2] = clampByte(average + (b - average) * (1 + gain));
  }
  return { data: next, width, height, channels };
}
