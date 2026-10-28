import { useState } from 'react';
import { PixelRatio, Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { palette } from '@/constants/colors';
import { PHONE_FRAME_WIDTH } from '@/hooks/use-phone-frame';

const VERTICAL = [126, 275];
const STEP = 119;
const FIRST = 79;

function designRows(): number[] {
  const rows: number[] = [];
  for (let line = FIRST; line < 1400; line += STEP) rows.push(line);
  return rows;
}

/** Equal top and bottom margins so the same 119px rhythm fills the measured screen. */
function centeredRows(height: number, scale: number): number[] {
  const step = STEP * scale;
  if (height <= 0 || step <= 0) return [];
  const intervals = Math.max(0, Math.round((height - FIRST * scale * 2) / step));
  const margin = (height - intervals * step) / 2;
  const rows: number[] = [];
  for (let index = 0; index <= intervals; index += 1) rows.push(margin + index * step);
  return rows;
}

export function ScreenGrid({ scale, sharp = false }: { scale: number; sharp?: boolean }) {
  const android = Platform.OS === 'android';
  const [box, setBox] = useState({ width: 0, height: 0 });
  const place = (value: number) => (sharp ? PixelRatio.roundToNearestPixel(value) : value);
  const thickness = sharp ? PixelRatio.roundToNearestPixel(Math.max(1, scale)) : Math.max(1, scale);
  const rows =
    android && box.height > 0 ? centeredRows(box.height, scale) : designRows().map((line) => line * scale);
  const columns =
    android && box.width > 0 ? VERTICAL.map((line) => (line / PHONE_FRAME_WIDTH) * box.width) : VERTICAL.map((line) => line * scale);

  const onLayout = (event: LayoutChangeEvent) => {
    if (!android) return;
    const { width, height } = event.nativeEvent.layout;
    setBox((current) => (current.width === width && current.height === height ? current : { width, height }));
  };

  return (
    <View pointerEvents="none" onLayout={onLayout} style={[StyleSheet.absoluteFill, styles.grid]}>
      {columns.map((left, index) => (
        <View key={`v-${VERTICAL[index]}`} style={[styles.vertical, { left: place(left), width: thickness }]} />
      ))}
      {rows.map((top, index) => (
        <View key={`h-${index}`} style={[styles.horizontal, { top: place(top), height: thickness }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    overflow: 'hidden',
  },
  vertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: palette.grid,
  },
  horizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: palette.grid,
  },
});
