import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { HomeTabBar } from '@/components/home/tab-bar';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack, returnTo } from '@/lib/navigation';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { useSearchPhoto } from '@/lib/search-photo';

const PHOTO = '#A1A1A1';
const KNIT = require('@/assets/images/detect/knit.png');
const GLASS_CARD = require('@/assets/images/detect/glass.png');

const ITEMS = [
  { id: 'knit-top', name: 'knit top', label: 'analyze.knit' },
  { id: 'zip-top', name: 'zip top', label: 'analyze.zip' },
  { id: 'ribbed-top', name: 'ribbed top', label: 'analyze.ribbed' },
] as const;

type ItemId = (typeof ITEMS)[number]['id'];

export default function DetectScreen() {
  const { t } = useTranslation();
  const photoUri = useSearchPhoto() ?? '';
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [selectedId, setSelectedId] = useState<ItemId | null>(null);
  const [photoHeight, setPhotoHeight] = useState(0);
  const selected = ITEMS.find((item) => item.id === selectedId) ?? null;
  const count: number = ITEMS.length;
  const title = count === 1 ? t('analyze.itemFound') : t('analyze.itemsFound', { count });
  const cta = selected ? t('analyze.findFor', { item: t(selected.label) }) : t('analyze.selectItem');
  const tabBottom = pinnedBottom(scale, insets.bottom);
  const footer = s(CONTENT_GAP) + s(61) + tabBottom;

  const back = () => {
    goBack('/adjust-photo');
  };

  const findMatches = () => {
    if (!selected) return;
    router.push({ pathname: '/finding-matches', params: { item: selected.id, name: selected.name } });
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <View
          style={{
            paddingTop: Math.max(s(43), insets.top + s(8)),
            paddingBottom: s(18),
          }}>
          <View style={{ height: s(24), justifyContent: 'center' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              hitSlop={12}
              onPress={back}
              style={{ position: 'absolute', left: s(18), width: s(24), height: s(24), zIndex: 1 }}>
              <Image
                source={require('@/assets/images/detect/back.png')}
                contentFit="contain"
                style={{ width: s(22), height: s(22) }}
              />
            </Pressable>
            <Text style={[styles.title, { fontSize: s(16), lineHeight: s(20) }]}>{title}</Text>
          </View>
        </View>

        <View style={styles.photo} onLayout={(event) => setPhotoHeight(event.nativeEvent.layout.height)}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} contentFit="cover" pointerEvents="none" style={StyleSheet.absoluteFill} />
          ) : null}
          <View style={{ flex: 1, alignItems: 'flex-end', justifyContent: 'center', paddingRight: s(19), paddingVertical: s(12) }}>
            <View style={{ gap: s(16) }}>
              {ITEMS.map((item) => {
                const gap = s(16);
                const available = photoHeight - s(51) - s(18) - s(23) - s(11) - s(24);
                const size = photoHeight > 0 ? Math.max(s(56), Math.min(s(91), (available - gap * 2) / 3)) : s(91);
                return (
                  <ItemCard
                    key={item.id}
                    name={t(item.label)}
                    size={size}
                    radius={s(8)}
                    selected={item.id === selectedId}
                    onPress={() => setSelectedId(item.id)}
                  />
                );
              })}
            </View>
          </View>

          <View style={{ paddingHorizontal: s(40), paddingBottom: s(23), alignItems: 'center', gap: s(11) }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !selected }}
              onPress={findMatches}
              style={({ pressed }) => [
                styles.cta,
                { height: s(51), borderRadius: s(26) },
                pressed && selected && styles.pressed,
              ]}>
              <Text style={[styles.ctaLabel, { fontSize: s(16), lineHeight: s(20) }]}>{cta}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.rescan')} hitSlop={8} onPress={() => returnTo('/scan')}>
              <Text style={[styles.rescan, { fontSize: s(15), lineHeight: s(18) }]}>
                {t('analyze.missing')}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={{ height: footer }} />
        <HomeTabBar scale={scale} bottom={tabBottom} active="scan" />
      </View>
    </View>
  );
}

function ItemCard({
  name,
  size,
  radius,
  selected,
  onPress,
}: {
  name: string;
  size: number;
  radius: number;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [{ width: size, height: size }, pressed && styles.pressed]}>
      <Image
        source={GLASS_CARD}
        contentFit="fill"
        pointerEvents="none"
        style={[styles.cardFill, { borderRadius: radius }]}
      />
      <View pointerEvents="none" style={[styles.cardImage, { borderRadius: radius }]}>
        <Image
          source={KNIT}
          contentFit="contain"
          style={{
            width: size * 0.92,
            height: size * 0.92,
            transform: [{ translateY: -size * 0.03 }],
          }}
        />
      </View>
      {selected ? (
        <View
          pointerEvents="none"
          style={[styles.cardStroke, { borderRadius: radius, borderWidth: 2, borderColor: palette.text }]}
        />
      ) : null}
    </Pressable>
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
    color: palette.text,
    fontWeight: '400',
  },
  photo: {
    flex: 1,
    backgroundColor: PHOTO,
  },
  cta: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.background,
  },
  ctaLabel: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
    textAlign: 'center',
  },
  rescan: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.86,
  },
  cardFill: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  cardImage: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardStroke: {
    ...StyleSheet.absoluteFill,
  },
});
