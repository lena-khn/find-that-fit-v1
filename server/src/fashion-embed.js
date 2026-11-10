import sharp from 'sharp';

const COLORS = [
  ['black', [20, 20, 20]],
  ['white', [236, 236, 236]],
  ['grey', [140, 140, 140]],
  ['brown', [120, 72, 42]],
  ['beige', [210, 186, 150]],
  ['red', [180, 40, 40]],
  ['orange', [210, 120, 40]],
  ['yellow', [220, 190, 50]],
  ['green', [50, 130, 70]],
  ['blue', [40, 80, 170]],
  ['purple', [110, 60, 150]],
  ['pink', [210, 120, 150]],
];

const EDGE = 32;

/** Compact colour and structure vector for retrieval. Same crop, same vector. */
export async function describeCrop(jpeg) {
  const sample = await sharp(jpeg).resize(EDGE, EDGE, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { data, info } = sample;
  const width = info.width || EDGE;
  const height = info.height || EDGE;
  const luma = new Float64Array(width * height);
  const hue = new Array(8).fill(0);
  const sat = new Array(8).fill(0);
  let red = 0;
  let green = 0;
  let blue = 0;
  let count = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 3;
      const r = data[index] / 255;
      const g = data[index + 1] / 255;
      const b = data[index + 2] / 255;
      luma[y * width + x] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const [h, s] = hueSat(r, g, b);
      hue[Math.min(7, Math.floor(h / 45))] += 1;
      sat[Math.min(7, Math.floor(s * 8))] += 1;
      red += data[index];
      green += data[index + 1];
      blue += data[index + 2];
      count += 1;
    }
  }
  const vector = [];
  const cells = 4;
  for (let cy = 0; cy < cells; cy += 1) {
    for (let cx = 0; cx < cells; cx += 1) {
      let sum = 0;
      let seen = 0;
      const x0 = Math.floor((cx * width) / cells);
      const x1 = Math.floor(((cx + 1) * width) / cells);
      const y0 = Math.floor((cy * height) / cells);
      const y1 = Math.floor(((cy + 1) * height) / cells);
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          sum += luma[y * width + x];
          seen += 1;
        }
      }
      vector.push(seen ? sum / seen : 0);
    }
  }
  for (const bin of hue) vector.push(count ? bin / count : 0);
  for (const bin of sat) vector.push(count ? bin / count : 0);
  const norm = Math.hypot(...vector) || 1;
  return {
    embedding: vector.map((value) => Math.round((value / norm) * 10000) / 10000),
    pattern: patternOf(luma, width, height),
    color: nearestColor(red / Math.max(1, count), green / Math.max(1, count), blue / Math.max(1, count)),
  };
}

function patternOf(luma, width, height) {
  let horizontal = 0;
  let vertical = 0;
  let count = 0;
  for (let y = 1; y < height; y += 1) {
    for (let x = 1; x < width; x += 1) {
      const value = luma[y * width + x];
      horizontal += Math.abs(value - luma[y * width + (x - 1)]);
      vertical += Math.abs(value - luma[(y - 1) * width + x]);
      count += 1;
    }
  }
  if (!count) return 'unknown';
  horizontal /= count;
  vertical /= count;
  const energy = horizontal + vertical;
  if (energy < 0.08) return 'solid';
  const ratio = horizontal / (vertical || 0.0001);
  if (ratio > 1.75 || ratio < 1 / 1.75) return 'striped';
  if (energy > 0.2) return 'patterned';
  return 'solid';
}

function nearestColor(r, g, b) {
  let best = 'unknown';
  let bestDistance = Infinity;
  for (const [name, sample] of COLORS) {
    const distance = (r - sample[0]) ** 2 + (g - sample[1]) ** 2 + (b - sample[2]) ** 2;
    if (distance < bestDistance) {
      best = name;
      bestDistance = distance;
    }
  }
  return best;
}

function hueSat(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let hue = 0;
  if (delta > 0) {
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  const sat = max === 0 ? 0 : delta / max;
  return [hue, sat];
}
