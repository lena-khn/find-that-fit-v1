import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { HomeTabBar } from '@/components/home/tab-bar';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack, returnTo } from '@/lib/navigation';
import { garmentKind, outfitParts, type PartName } from '@/lib/outfit-parts';
import { setSelectedItem, useDetections } from '@/lib/pipeline-session';
import type { ClothingItem } from '@/lib/pipeline';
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

type CardItem = { id: string; label: string; name: string; source: ClothingItem | null };

export default function DetectScreen() {
  const { t } = useTranslation();
  const photoUri = useSearchPhoto() ?? '';
  const detected = useDetections();
  const cards: CardItem[] = detected.length
    ? detected.slice(0, 3).map((item) => ({ id: item.id, label: item.label, name: item.label, source: item }))
    : ITEMS.map((item) => ({ id: item.id, label: item.label, name: item.name, source: null }));
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [partName, setPartName] = useState<PartName>('whole');
  const [photoHeight, setPhotoHeight] = useState(0);
  const selected = cards.find((item) => item.id === selectedId) ?? null;
  const detectedBox = selected?.source?.bbox;
  const kind = selected?.source ? (detectedBox ? garmentKind(selected.source.label) : null) : selected ? 'top' : null;
  const box = detectedBox ?? { x: selected?.source ? 0 : 0.18, y: selected?.source ? 0 : 0.1, w: selected?.source ? 1 : 0.64, h: selected?.source ? 1 : 0.76 };
  const parts = selected ? outfitParts(selected.id, kind, box) : [];
  const part = parts.find((item) => item.part === partName) ?? parts[0] ?? null;
  const garmentLabel = selected ? labelFor(selected.label, t) : '';
  const partLabel = part && part.part !== 'whole' ? t(`parts.${part.part}`) : '';
  const chosenLabel = partLabel ? `${garmentLabel} ${partLabel}` : garmentLabel;
  const count = cards.length;
  const title = count === 1 ? t('analyze.itemFound') : t('analyze.itemsFound', { count });
  const cta = selected ? t('analyze.findFor', { item: chosenLabel }) : t('analyze.selectItem');
  const tabBottom = pinnedBottom(scale, insets.bottom);
  const footer = s(CONTENT_GAP) + s(61) + tabBottom;

  const back = () => {
    goBack('/adjust-photo');
  };

  const findMatches = () => {
    if (!selected || !part) return;
    const searchId = part.id;
    const rawLabel = selected.source?.label || selected.name;
    setSelectedItem({
      id: searchId,
      label: part.part === 'whole' ? rawLabel : `${rawLabel} ${part.part}`,
      confidence: selected.source?.confidence ?? 1,
      bbox: selected.source?.bbox ? part.bbox : undefined,
      image: selected.source?.image,
      attributes: selected.source?.attributes,
      embedding: part.part === 'whole' ? selected.source?.embedding : undefined,
      part: part.part,
    });
    router.push({ pathname: '/finding-matches', params: { item: searchId, name: chosenLabel } });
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
              {cards.map((item) => {
                const gap = s(16);
                const partRow = selected && parts.length > 1 ? s(44) : 0;
                const available = photoHeight - s(51) - s(18) - s(23) - s(11) - s(24) - partRow;
                const slots = Math.max(cards.length, 1);
                const size = photoHeight > 0 ? Math.max(s(56), Math.min(s(91), (available - gap * (slots - 1)) / slots)) : s(91);
                return (
                  <ItemCard
                    key={item.id}
                    name={labelFor(item.label, t)}
                    size={size}
                    radius={s(8)}
                    selected={item.id === selectedId}
                    onPress={() => {
                      setSelectedId(item.id);
                      setPartName('whole');
                    }}
                  />
                );
              })}
            </View>
          </View>

          {selected && parts.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: s(8), paddingHorizontal: s(16), paddingBottom: s(12) }}>
              {parts.map((item) => {
                const active = item.part === (part?.part ?? 'whole');
                const name = item.part === 'whole' ? t('parts.whole') : t(`parts.${item.part}`);
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={name}
                    accessibilityState={{ selected: active }}
                    onPress={() => setPartName(item.part)}
                    style={{
                      height: s(32),
                      paddingHorizontal: s(12),
                      borderRadius: s(16),
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: active ? palette.text : palette.white,
                      borderWidth: active ? 0 : 1,
                      borderColor: 'rgba(18,18,18,0.18)',
                    }}>
                    <Text style={{ fontFamily: sf.medium, fontSize: s(12), color: active ? palette.white : palette.text }}>{name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}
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

function labelFor(label: string, t: (key: string) => string) {
  if (label.startsWith('analyze.') || label.startsWith('fashion.')) {
    const text = t(label);
    return text === label ? label : text;
  }
  const key = `fashion.${label}`;
  const text = t(key);
  return text === key ? label : text;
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
