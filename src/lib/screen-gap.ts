/** Space kept between a pinned control and the screen edge, past the safe area. */
export const PINNED_GAP = 16;

/**
 * Space between scrolling content and a fixed header, search bar, or bottom bar.
 * Put this on the fixed piece so it stays put while the list scrolls.
 */
export const CONTENT_GAP = 16;

export function pinnedBottom(scale: number, inset: number, gap = PINNED_GAP) {
  return inset + gap * scale;
}

export function pinnedTop(scale: number, inset: number, floor = 36) {
  return Math.max(floor * scale, inset + 12 * scale);
}
