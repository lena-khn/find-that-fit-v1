import { Image } from '@/components/sharp-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

export const SPLASH_DURATION_MS = 2300;

const LOGO = require('@/assets/images/logo.png');
const ASSET_WIDTH = 219;
const ASSET_HEIGHT = 132;
const ICON_BAND = 70;
const WORD_TOP = 96;

const FADE = Easing.out(Easing.cubic);
const ICON_DELAY_MS = 200;
const ICON_FADE_MS = 700;
const WORD_DELAY_MS = 800;
const WORD_FADE_MS = 750;

type SplashMarkProps = {
  width: number;
  height: number;
};

export function SplashMark({ width, height }: SplashMarkProps) {
  const unit = width / ASSET_WIDTH;

  return (
    <View
      style={{ width, height }}
      accessibilityLabel="FindThatFit"
      accessibilityRole="image">
      <FadeSlice
        delay={ICON_DELAY_MS}
        duration={ICON_FADE_MS}
        top={0}
        height={ICON_BAND * unit}
        boxWidth={width}
        boxHeight={height}
      />
      <FadeSlice
        delay={WORD_DELAY_MS}
        duration={WORD_FADE_MS}
        top={WORD_TOP * unit}
        height={(ASSET_HEIGHT - WORD_TOP) * unit}
        boxWidth={width}
        boxHeight={height}
      />
    </View>
  );
}

function FadeSlice({
  delay,
  duration,
  top,
  height,
  boxWidth,
  boxHeight,
}: {
  delay: number;
  duration: number;
  top: number;
  height: number;
  boxWidth: number;
  boxHeight: number;
}) {
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration, easing: FADE }));
    return () => cancelAnimation(opacity);
  }, [delay, duration, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[styles.slice, { top, height, width: boxWidth }, animatedStyle]}>
      <Image
        source={LOGO}
        contentFit="fill"
        style={{
          position: 'absolute',
          width: boxWidth,
          height: boxHeight,
          top: -top,
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slice: {
    position: 'absolute',
    left: 0,
    overflow: 'hidden',
  },
});
