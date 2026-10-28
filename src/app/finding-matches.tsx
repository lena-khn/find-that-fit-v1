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
import { pinnedBottom } from '@/lib/screen-gap';
import { inTab, MATCHES } from '@/lib/matches';
import { goBack } from '@/lib/navigation';
import { isOnline } from '@/lib/network';

const WAIT_MS = 2400;
const STROKE = '#CACACA';

const ITEM_LABEL = {
  'knit top': 'analyze.knit',
  'zip top': 'analyze.zip',
  'ribbed top': 'analyze.ribbed',
} as const;

export default function FindingMatchesScreen() {
  const { t } = useTranslation();
  const { item, name } = useLocalSearchParams<{ item?: string; name?: string }>();
  const itemName = typeof name === 'string' && name.length > 0 ? name : 'knit top';
  const itemId = typeof item === 'string' ? item : '';
  const { frameWidth: column, scale, height, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [dots, setDots] = useState(1);

  useEffect(() => {
    const ellipsis = setInterval(() => setDots((count) => (count % 3) + 1), 420);
    const timer = setTimeout(() => {
      const params = { item: itemId, name: itemName };
      if (!isOnline()) {
        router.replace({ pathname: '/offline', params });
        return;
      }
      const exact = MATCHES.some((match) => inTab(match, 'exact'));
      router.replace(exact ? { pathname: '/results', params } : '/no-matches');
    }, WAIT_MS);
    return () => {
      clearInterval(ellipsis);
      clearTimeout(timer);
    };
  }, [itemId, itemName]);

  const leave = () => {
    goBack('/detect');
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
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} hitSlop={12} onPress={leave}>
            <Image
              source={require('@/assets/images/analyzing/back.png')}
              contentFit="contain"
              style={{ width: s(24), height: s(24) }}
            />
          </Pressable>
        </View>

        <View style={[styles.center, { bottom: s(40) }]} pointerEvents="none">
          <AnalyzingMark width={s(108)} />
          <Text style={[styles.title, { fontSize: s(30), lineHeight: s(36), marginTop: s(18) }]}>
            {t('analyze.finding')}
            {'.'.repeat(dots)}
            <Text style={styles.dotSpacer}>{'.'.repeat(3 - dots)}</Text>
          </Text>
          <Text style={[styles.subtitle, { fontSize: s(13), lineHeight: s(18), marginTop: s(8) }]}>
            {t('analyze.searching', {
              item: t(ITEM_LABEL[itemName as keyof typeof ITEM_LABEL] ?? 'analyze.knit'),
            })}
          </Text>
        </View>

        <View
          style={{
            position: 'absolute',
            left: s(40),
            right: s(40),
            bottom: pinnedBottom(scale, insets.bottom),
          }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.cancel')}
            onPress={leave}
            style={({ pressed }) => [
              styles.cancel,
              { height: s(51), borderRadius: s(26) },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.cancelLabel, { fontSize: s(16), lineHeight: s(20) }]}>{t('common.cancel')}</Text>
          </Pressable>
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
  cancel: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: STROKE,
  },
  cancelLabel: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.86,
  },
});
