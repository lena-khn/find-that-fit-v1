type Box = { w: number; h: number };

export function clothingFound(signal: string | undefined, crop: Box, stage: Box) {
  if (signal === '0') return false;
  if (stage.w <= 0 || crop.w <= 0 || crop.h <= 0) return true;
  return crop.w >= stage.w * 0.12 && crop.h >= stage.h * 0.12;
}
