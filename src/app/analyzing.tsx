import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AnalyzingMark } from '@/components/analyzing-mark';
import { ScreenGrid } from '@/components/screen-grid';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack } from '@/lib/navigation';
import { markSearched } from '@/lib/intro';
import { kindForLook, recordSearch } from '@/lib/recent-searches';
import { getSearchPhoto, resolveSearchPhoto, useSearchPhoto } from '@/lib/search-photo';

const ITEM_COUNT = 3;
const STEP_MS = 1700;
const FOUND_MS = 1300;

const PHRASES = ['analyze.detect', 'analyze.search', 'analyze.rank'] as const;

export default function AnalyzingScreen() {
  const { t } = useTranslation();
  const { found, demo, look, photo } = useLocalSearchParams<{ found?: string; demo?: string; look?: string; photo?: string }>();
  const missed = found === '0';
  const photoUri = useSearchPhoto() || resolveSearchPhoto(photo) || '';
  const { frameWidth: column, scale, height, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [step, setStep] = useState(0);
  const [dots, setDots] = useState(1);
  const title = step < PHRASES.length ? t('analyze.title') : t('analyze.found', { count: ITEM_COUNT });

  useEffect(() => {
    if (demo === '1') return;
    const lookName = typeof look === 'string' ? look.trim() : '';
    recordSearch({
      title: lookName || t('home.outfitSearch'),
      count: missed ? 0 : ITEM_COUNT,
      kind: lookName ? kindForLook(lookName) : 'upload',
      photoUri: getSearchPhoto() || photoUri || undefined,
    });
    markSearched();
  }, [demo, look, photo, missed, t, photoUri]);

  useEffect(() => {
    const timers = missed
      ? [
          setTimeout(() => setStep(1), STEP_MS),
          setTimeout(() => setStep(2), STEP_MS * 2),
          setTimeout(() => router.replace('/nothing-detected'), STEP_MS * 3),
        ]
      : [
          setTimeout(() => setStep(1), STEP_MS),
          setTimeout(() => setStep(2), STEP_MS * 2),
          setTimeout(() => setStep(3), STEP_MS * 3),
          setTimeout(() => router.replace('/detect'), STEP_MS * 3 + FOUND_MS),
        ];
    const ellipsis = setInterval(() => setDots((count) => (count % 3) + 1), 420);
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(ellipsis);
    };
  }, [missed, photoUri]);

  const back = () => {
    goBack('/adjust-photo');
  };

  return (
    <View style={styles.screen}>
      <View style={[{ width: column, overflow: 'hidden' }, Platform.OS === 'android' ? { flex: 1 } : { height }]}>
        <ScreenGrid scale={scale} />
        <View
          style={{
            paddingTop: Math.max(s(46), insets.top + s(12)),
            paddingHorizontal: s(20),
          }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} hitSlop={12} onPress={back}>
            <Image
              source={require('@/assets/images/analyzing/back.png')}
              contentFit="contain"
              style={{ width: s(24), height: s(24) }}
            />
          </Pressable>
        </View>

        <View style={styles.center} pointerEvents="none">
          <AnalyzingMark width={s(108)} />
          <View style={{ marginTop: s(32), alignItems: 'center' }}>
            <Text
              style={[
                styles.title,
                { fontSize: s(30), lineHeight: s(36), maxWidth: s(280) },
              ]}>
              {title}
            </Text>
            {step < PHRASES.length ? (
              <Text style={[styles.subtitle, { fontSize: s(12), lineHeight: s(16), marginTop: s(8) }]}>
                {t(PHRASES[step])}
                {'.'.repeat(dots)}
                <Text style={styles.dotSpacer}>{'.'.repeat(3 - dots)}</Text>
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  subtitle: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  dotSpacer: {
    color: 'transparent',
  },
});
