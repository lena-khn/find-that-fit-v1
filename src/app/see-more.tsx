import { Image, type ImageSource } from '@/components/sharp-image';
import { router } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { androidPillText } from '@/lib/pill-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';
import { getProfile } from '@/lib/profile';
import { requestSearchLimit } from '@/lib/search-limit';
import { takeSearch } from '@/lib/search-quota';

const HAIRLINE = 'rgba(148,148,148,0.5)';
const PILL = '#2A2A2A';
const BACK = require('@/assets/images/product/back.png');

const LOOKS: { image: ImageSource; label: string; key: 'home.trendSoft' | 'home.trendQuiet' | 'home.trendCherry' | 'home.trendAnimal' }[] = [
  { image: require('@/assets/images/home/trend-soft.png'), label: 'Soft Power', key: 'home.trendSoft' },
  { image: require('@/assets/images/home/trend-quiet.png'), label: 'Quiet Luxury', key: 'home.trendQuiet' },
  { image: require('@/assets/images/home/trend-cherry.png'), label: 'Cherry Reds', key: 'home.trendCherry' },
  { image: require('@/assets/images/home/trend-animal.png'), label: 'Animal Prints', key: 'home.trendAnimal' },
];

const GRID = [...LOOKS, ...LOOKS, ...LOOKS];

export default function SeeMoreScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const pad = s(22);
  const gapX = s(18);
  const gapY = s(12);
  const cardW = (column - pad * 2 - gapX) / 2;
  const cardH = cardW * (178 / 170);

  const searchLook = (label: string) => {
    if (!takeSearch(getProfile().plan)) {
      requestSearchLimit();
      router.navigate('/home');
      return;
    }
    router.push({ pathname: '/analyzing', params: { look: label } });
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <View
          style={{
            marginTop: Math.max(insets.top + s(8), s(36)),
            marginBottom: s(20),
            height: s(34),
            justifyContent: 'center',
            paddingHorizontal: s(22),
            backgroundColor: palette.background,
          }}>
          <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{t('home.trending')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={10}
            onPress={() => goBack('/home')}
            style={{ position: 'absolute', left: s(16), width: s(28), height: s(28), justifyContent: 'center' }}>
            <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
          </Pressable>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: pad,
            paddingBottom: pinnedBottom(scale, insets.bottom) + s(24),
          }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: gapX, rowGap: gapY }}>
            {GRID.map((look, index) => (
              <Pressable
                key={`${look.label}-${index}`}
                accessibilityRole="button"
                accessibilityLabel={`${t('common.search')} ${t(look.key)}`}
                onPress={() => searchLook(look.label)}
                style={({ pressed }) => [{ width: cardW, height: cardH, borderRadius: s(28), opacity: pressed ? 0.92 : 1 }]}>
                <View
                  style={{
                    flex: 1,
                    borderRadius: s(28),
                    overflow: 'hidden',
                    borderWidth: 1,
                    borderColor: HAIRLINE,
                    backgroundColor: palette.white,
                  }}>
                  <Image source={look.image} contentFit="cover" accessible={false} style={StyleSheet.absoluteFill} />
                  <View
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: s(10),
                      alignItems: 'center',
                    }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        backgroundColor: PILL,
                        borderRadius: s(11),
                        paddingHorizontal: s(12),
                        height: s(22),
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.pill,
                          { fontSize: s(12), flexShrink: 0, textAlign: 'center' },
                          Platform.OS === 'android' ? androidPillText : { lineHeight: s(16) },
                        ]}>
                        {t(look.key)}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        </ScrollView>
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
  title: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  pill: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.white,
  },
});
