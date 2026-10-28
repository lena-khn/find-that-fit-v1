import { Image, type ImageSource } from '@/components/sharp-image';
import { useState } from 'react';
import { PixelRatio, Platform, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { ScreenGrid } from '@/components/screen-grid';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { pinnedBottom } from '@/lib/screen-gap';

export function OnboardingFrame({
  hero,
  lead,
  strong,
  body,
  step,
  action,
  onAction,
  compactHero = false,
  heroRatio,
}: {
  hero: ImageSource;
  lead: string;
  strong: string;
  body: string;
  step: 0 | 1 | 2;
  action: string;
  onAction: () => void;
  compactHero?: boolean;
  heroRatio?: number;
}) {
  const { insets, scale, frameWidth, originX } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const android = Platform.OS === 'android';
  const [heroBox, setHeroBox] = useState<{ width: number; height: number } | null>(null);
  const topPad = android ? Math.max(insets.top + s(12), s(56)) + s(24) : Math.max(insets.top + s(12), s(56));
  const cardBottom = android ? s(15) : pinnedBottom(scale, insets.bottom);

  const onHeroBox = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (heroRatio) {
      let nextWidth = width;
      let nextHeight = nextWidth / heroRatio;
      if (nextHeight > height) {
        nextHeight = height;
        nextWidth = nextHeight * heroRatio;
      }
      const next = {
        width: PixelRatio.roundToNearestPixel(nextWidth),
        height: PixelRatio.roundToNearestPixel(nextHeight),
      };
      setHeroBox((current) => (current && current.width === next.width && current.height === next.height ? current : next));
      return;
    }
    if (!android || compactHero) return;
    const next = {
      width: PixelRatio.roundToNearestPixel(width),
      height: PixelRatio.roundToNearestPixel(height),
    };
    setHeroBox((current) => (current && current.width === next.width && current.height === next.height ? current : next));
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: frameWidth, flex: 1, marginLeft: originX }}>
        <ScreenGrid scale={scale} sharp={android} />
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}>
          <View style={{ paddingTop: topPad, alignItems: 'center' }}>
            <Image
              source={
                android
                  ? require('@/assets/images/onboarding/logo-lockup-android.png')
                  : require('@/assets/images/onboarding/logo-lockup.png')
              }
              contentFit="contain"
              decodeFormat={android ? 'argb' : undefined}
              accessibilityLabel="FindThatFit"
              style={{ width: s(176), height: s(28) }}
            />
          </View>
          <View
            onLayout={onHeroBox}
            style={{
              flex: 1,
              minHeight: s(140),
              marginTop: s(20),
              marginBottom: s(16),
              marginHorizontal: compactHero ? s(28) : s(12),
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Image
              source={hero}
              contentFit={heroRatio && heroBox ? 'fill' : 'contain'}
              decodeFormat={android ? 'argb' : undefined}
              accessible={false}
              style={
                compactHero
                  ? { width: '100%', height: s(312) }
                  : heroBox
                    ? { width: heroBox.width, height: heroBox.height }
                    : styles.hero
              }
            />
          </View>
          <View
            style={[
              styles.card,
              {
                marginHorizontal: s(15),
                marginBottom: cardBottom,
                borderRadius: s(40),
                paddingTop: s(32),
                paddingBottom: s(16),
                paddingHorizontal: s(16),
              },
            ]}>
            <Text style={[styles.title, { fontSize: s(30), lineHeight: s(36) }]}>
              <Text style={styles.titleLead}>{lead}{'\n'}</Text>
              <Text style={styles.titleStrong}>{strong}</Text>
            </Text>
            <Text style={[styles.subtitle, { marginTop: s(16), fontSize: s(13), lineHeight: s(18) }]}>{body}</Text>
            <View style={[styles.dots, { marginTop: s(22), gap: s(4) }]}>
              {[0, 1, 2].map((index) => (
                <View key={index} style={[index === step ? styles.dash : styles.dot, pill(index === step ? 17 : 5, scale)]} />
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={onAction}
              style={({ pressed }) => [
                styles.button,
                {
                  marginTop: s(18),
                  marginHorizontal: s(9),
                  height: s(50),
                  borderRadius: s(25),
                },
                pressed && styles.buttonPressed,
              ]}>
              <Text style={[styles.buttonLabel, { fontSize: s(16) }]}>{action}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

function pill(width: number, scale: number) {
  const height = 5 * scale;
  return { width: width * scale, height, borderRadius: height / 2 };
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  hero: {
    width: '100%',
    height: '100%',
  },
  card: {
    backgroundColor: palette.white,
    alignItems: 'center',
    ...Platform.select({
      web: {
        boxShadow: '1px 3px 5px rgba(0, 0, 0, 0.1)',
      },
      default: {
        shadowColor: '#000000',
        shadowOffset: { width: 1, height: 3 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 2,
      },
    }),
  },
  title: {
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  titleLead: {
    fontFamily: sf.medium,
    color: palette.textMuted,
    fontWeight: '400',
  },
  titleStrong: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  subtitle: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dash: {
    backgroundColor: palette.text,
  },
  dot: {
    backgroundColor: palette.dot,
  },
  button: {
    alignSelf: 'stretch',
    backgroundColor: palette.logo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
});
