import { Image, type ImageSource } from '@/components/sharp-image';
import { useEffect } from 'react';
import { PixelRatio, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

const CARDS: ImageSource[] = [
  require('@/assets/images/home/carousel-jacket.png'),
  require('@/assets/images/home/carousel-denim.png'),
  require('@/assets/images/home/carousel-skirt.png'),
];

const CARD_ASPECT = 174 / 202;
const COUNT = CARDS.length;
const HOLD_MS = 1400;
const SWITCH_MS = 560;
const PERSPECTIVE = 1200;
const SIDE_SCALE = 0.84;
const CYCLE_MS = HOLD_MS + SWITCH_MS;

type HeroCarouselProps = {
  width: number;
  height: number;
  style?: StyleProp<ViewStyle>;
};

type Pose = {
  x: number;
  y: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  z: number;
};

function switchEase(amount: number) {
  'worklet';
  return amount < 0.5 ? 4 * amount * amount * amount : 1 - Math.pow(-2 * amount + 2, 3) / 2;
}

function wrapOffset(index: number, progress: number) {
  'worklet';
  let offset = index - progress;
  offset %= COUNT;
  if (offset > COUNT / 2) offset -= COUNT;
  if (offset < -COUNT / 2) offset += COUNT;
  return offset;
}

function fanPose(offset: number): Pose {
  'worklet';
  const distance = Math.abs(offset);
  const side = offset < 0 ? -1 : 1;

  if (distance <= 1) {
    const turning = Math.sin(distance * Math.PI);
    return {
      x: offset,
      y: distance * 0.02,
      rotX: 0,
      rotY: -side * turning * 8,
      rotZ: offset * 8,
      scale: 1 - distance * (1 - SIDE_SCALE),
      z: 40 - distance * 16,
    };
  }

  const trip = (distance - 1) / 0.5;
  return {
    x: side * (1 - trip),
    y: 0.02,
    rotX: 0,
    rotY: 0,
    rotZ: side * 8 * (1 - trip),
    scale: SIDE_SCALE,
    z: 8,
  };
}

export function HeroCarousel({ width, height, style }: HeroCarouselProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const cardHeight = PixelRatio.roundToNearestPixel(height * 0.66);
  const cardWidth = PixelRatio.roundToNearestPixel(cardHeight * CARD_ASPECT);
  const spread = PixelRatio.roundToNearestPixel(cardWidth * 0.56);
  const spreadValue = useSharedValue(spread);
  const cardHeightValue = useSharedValue(cardHeight);

  useEffect(() => {
    spreadValue.value = spread;
    cardHeightValue.value = cardHeight;
  }, [cardHeight, cardHeightValue, spread, spreadValue]);

  useFrameCallback((frame) => {
    if (reducedMotion) return;
    const time = frame.timeSinceFirstFrame ?? 0;
    const step = Math.floor(time / CYCLE_MS);
    const into = time - step * CYCLE_MS;
    progress.value = into <= HOLD_MS ? step : step + switchEase((into - HOLD_MS) / SWITCH_MS);
  }, !reducedMotion);

  return (
    <View pointerEvents="none" style={[styles.stage, { width, height }, style]}>
      {CARDS.map((source, index) => (
        <CarouselCard
          key={index}
          source={source}
          index={index}
          progress={progress}
          cardWidth={cardWidth}
          cardHeight={cardHeight}
          spread={spreadValue}
          lift={cardHeightValue}
          originX={(width - cardWidth) / 2}
          originY={(height - cardHeight) / 2}
        />
      ))}
    </View>
  );
}

function CarouselCard({
  source,
  index,
  progress,
  cardWidth,
  cardHeight,
  spread,
  lift,
  originX,
  originY,
}: {
  source: ImageSource;
  index: number;
  progress: SharedValue<number>;
  cardWidth: number;
  cardHeight: number;
  spread: SharedValue<number>;
  lift: SharedValue<number>;
  originX: number;
  originY: number;
}) {
  const animated = useAnimatedStyle(() => {
    const pose = fanPose(wrapOffset(index, progress.value));
    return {
      zIndex: Math.round(pose.z),
      transform: [
        { perspective: PERSPECTIVE },
        { translateX: pose.x * spread.value },
        { translateY: pose.y * lift.value },
        { rotateX: `${pose.rotX}deg` },
        { rotateY: `${pose.rotY}deg` },
        { rotateZ: `${pose.rotZ}deg` },
        { scale: pose.scale },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.card,
        {
          width: cardWidth,
          height: cardHeight,
          left: originX,
          top: originY,
        },
        animated,
      ]}>
      <Image
        source={source}
        contentFit="contain"
        accessible={false}
        style={{ width: cardWidth, height: cardHeight }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    position: 'absolute',
    backgroundColor: 'transparent',
  },
});
