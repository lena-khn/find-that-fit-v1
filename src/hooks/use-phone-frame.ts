import { PixelRatio, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppHistory } from '@/lib/navigation';

export const PHONE_FRAME_WIDTH = 402;
export const PHONE_FRAME_HEIGHT = 874;

// Large-phone width. Handsets, including landscape, stay on this column.
const MAX_PHONE_WIDTH = 430;
// iPad and other tablets. Phones in landscape stay below this because their short side is under 600.
const TABLET_SHORT_SIDE = 600;
// Wider than a phone, still capped so cards and type do not span a full iPad.
const TABLET_CONTENT_WIDTH = 640;

export function isTabletWindow(width: number, height: number) {
  return Math.min(width, height) >= TABLET_SHORT_SIDE;
}

export function usePhoneFrame() {
  useAppHistory();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const safeWidth = Math.max(0, width - insets.left - insets.right);
  const tablet = isTabletWindow(width, height);
  const column = tablet
    ? PixelRatio.roundToNearestPixel(Math.min(safeWidth, TABLET_CONTENT_WIDTH))
    : Math.min(safeWidth, MAX_PHONE_WIDTH);
  // Scale from the content column so every measurement grows together. Phones use the same formula as before.
  const scale = column / PHONE_FRAME_WIDTH;
  const frameWidth = column;
  const frameHeight = height;
  const originX = insets.left + (safeWidth - column) / 2;
  const originY = 0;

  return { width, height, insets, scale, frameWidth, frameHeight, originX, originY, tablet };
}
