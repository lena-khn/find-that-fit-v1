import { Image } from '@/components/sharp-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { CollectionDetail } from '@/components/collections/collection-detail';
import { EmptySaved } from '@/components/collections/empty-saved';
import { SaveToast } from '@/components/collections/save-toast';
import { UnsaveSheet } from '@/components/collections/unsave-sheet';
import { HomeTabBar } from '@/components/home/tab-bar';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { androidPillText } from '@/lib/pill-text';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import {
  canCreateCollection,
  findCollection,
  FREE_COLLECTION_LIMIT,
  removeFromCollection,
  SAVED_ITEMS_ID,
  savedWithoutBoard,
  statusForItem,
  takeCollectionFlash,
  unsaveItem,
  useCollections,
} from '@/lib/collections';
import { formatPrice, MATCHES, type MatchItem, type MatchKind } from '@/lib/matches';
import { goBack } from '@/lib/navigation';
import { useProfile } from '@/lib/profile';
import { useSavedMap } from '@/lib/saved-matches';

const GOLD = '#FFBB00';
const TRACK = '#DFDFDF';
const HAIRLINE = '#EAEAEA';
const PHOTO = '#B4B4B4';
const PLUS = require('@/assets/images/collections/plus.png');
const BOLT = require('@/assets/images/home/bolt.png');
const CHEVRON = require('@/assets/images/home/chevron.png');
const HEART_ON = require('@/assets/images/product/heart-filled.png');

const TAG: Record<MatchKind, { label: 'matches.exact' | 'matches.closeMatch' | 'matches.similar' | 'matches.dupe'; color: string }> = {
  exact: { label: 'matches.exact', color: '#60B868' },
  close: { label: 'matches.closeMatch', color: '#50B0D8' },
  similar: { label: 'matches.similar', color: '#9CC8FC' },
  dupe: { label: 'matches.dupe', color: '#A870BC' },
};

const bannerFill = Platform.select({
  web: { backgroundImage: 'linear-gradient(90deg, rgba(18,18,18,0.11) 0%, rgba(120,120,120,0.11) 100%)' },
  default: {
    experimental_backgroundImage: 'linear-gradient(90deg, rgba(18,18,18,0.11) 0%, rgba(120,120,120,0.11) 100%)',
  },
}) as ViewStyle;

const pillShadow = Platform.select({
  web: { boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.08)' },
  default: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
}) as ViewStyle;

type Tab = 'boards' | 'saved';

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

export default function CollectionsScreen() {
  const { t } = useTranslation();
  const pro = useProfile().plan !== 'Free';
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const openedId = first(params.id);
  const library = useCollections();
  const isEmpty = library.collections.length === 0 && library.savedItemIds.length === 0;
  const opened = openedId ? findCollection(openedId) : null;
  const [notice, setNotice] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      const message = takeCollectionFlash();
      if (message) setNotice(message);
      return () => setNotice(null);
    }, []),
  );
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const tabBottom = pinnedBottom(scale, insets.bottom);
  const [tab, setTab] = useState<Tab>('boards');
  const [pending, setPending] = useState<MatchItem | null>(null);
  const fromBoard = Boolean(opened && opened.id !== SAVED_ITEMS_ID);

  const back = () => {
    goBack('/collections');
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        {opened ? (
          <CollectionDetail
            collection={opened}
            scale={scale}
            column={column}
            top={Math.max(insets.top + s(6), s(33))}
            bottomPad={s(61) + tabBottom + s(36)}
            onBack={back}
            onUnsave={setPending}
          />
        ) : isEmpty ? (
          <EmptySaved scale={scale} topInset={insets.top} bottomPad={s(61) + tabBottom + s(CONTENT_GAP)} />
        ) : (
          <View style={{ flex: 1 }}>
          <View
            style={{
              marginTop: Math.max(insets.top + s(8), s(37)),
              marginBottom: s(8),
              paddingHorizontal: s(22),
              height: s(34),
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: palette.background,
            }}>
            <Text style={[styles.title, { fontSize: s(26), lineHeight: s(32) }]}>{pro ? t('collections.titlePro') : t('collections.title')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('collections.new')}
              onPress={() => router.push('/collection-new')}
              style={{
                width: s(34),
                height: s(34),
                borderRadius: s(17),
                borderWidth: 1,
                borderColor: '#C4C4C4',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Image source={PLUS} contentFit="contain" style={{ width: s(14), height: s(14) }} />
            </Pressable>
          </View>

          <Segment tab={tab} onChange={setTab} s={s} />
          <ScrollView
            key={tab}
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: s(61) + tabBottom + s(36) }}>
            {tab === 'boards' ? <Boards scale={scale} column={column} /> : <SavedList scale={scale} onUnsave={setPending} />}
          </ScrollView>
          </View>
        )}
        <HomeTabBar scale={scale} bottom={tabBottom} active="collections" />
        {notice ? (
          <SaveToast message={notice} top={Math.max(insets.top + s(8), s(12))} scale={scale} onDismiss={() => setNotice(null)} />
        ) : null}
        <UnsaveSheet
          visible={pending != null}
          scale={scale}
          width={column}
          bottom={Math.max(s(16), insets.bottom)}
          title={fromBoard ? t('collections.removeTitle') : undefined}
          action={fromBoard ? t('collections.removeAction') : undefined}
          onCancel={() => setPending(null)}
          onConfirm={() => {
            if (pending) {
              if (fromBoard && opened) removeFromCollection(opened.id, pending.id);
              else unsaveItem(pending.id);
            }
            setPending(null);
          }}
        />
      </View>
    </View>
  );
}

function Segment({ tab, onChange, s }: { tab: Tab; onChange: (tab: Tab) => void; s: (value: number) => number }) {
  const { t } = useTranslation();
  const options: { id: Tab; label: string }[] = [
    { id: 'boards', label: t('collections.boards') },
    { id: 'saved', label: t('collections.saved') },
  ];
  return (
    <View
      style={{
        marginTop: s(28),
        marginBottom: s(32),
        marginHorizontal: s(22),
        height: s(42),
        borderRadius: s(21),
        backgroundColor: TRACK,
        flexDirection: 'row',
        padding: s(4),
      }}>
      {options.map((option) => (
        <SegmentTab
          key={option.id}
          label={option.label}
          selected={tab === option.id}
          radius={s(17)}
          fontSize={s(15)}
          lineHeight={s(20)}
          onPress={() => onChange(option.id)}
        />
      ))}
    </View>
  );
}

function SegmentTab({
  label,
  selected,
  radius,
  fontSize,
  lineHeight,
  onPress,
}: {
  label: string;
  selected: boolean;
  radius: number;
  fontSize: number;
  lineHeight: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        { flex: 1, borderRadius: radius, alignItems: 'center', justifyContent: 'center' },
        selected ? { backgroundColor: palette.white, ...pillShadow } : null,
      ]}>
      <Text style={[styles.segment, { fontSize, lineHeight }]}>{label}</Text>
    </Pressable>
  );
}

function Boards({ scale, column }: { scale: number; column: number }) {
  const { t } = useTranslation();
  const pro = useProfile().plan !== 'Free';
  const s = (value: number) => value * scale;
  const { collections } = useCollections();
  const locked = !canCreateCollection();
  const gap = s(16);
  const cardW = (column - s(21) * 2 - gap) / 2;
  const cardH = cardW * (168 / 171);
  return (
    <View>
      {pro ? null : <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('collections.goPro')}
        onPress={() => router.push('/paywall')}
        style={[
          bannerFill,
          {
            marginTop: s(4),
            marginHorizontal: s(22),
            height: s(59),
            borderRadius: s(30),
            paddingLeft: s(7),
            paddingRight: s(16),
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: palette.background,
            borderWidth: 0.5,
            borderColor: palette.text,
          },
        ]}>
        <View
          style={{
            width: s(45),
            height: s(45),
            borderRadius: s(23),
            backgroundColor: '#2A2A2A',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Image source={BOLT} contentFit="contain" style={{ width: s(16), height: s(22) }} />
        </View>
        <View style={{ flex: 1, marginLeft: s(12) }}>
          <Text style={[styles.bannerCount, { fontSize: s(13), lineHeight: s(16) }]} numberOfLines={1}>
            {t('collections.used', { count: collections.length, limit: FREE_COLLECTION_LIMIT })}
          </Text>
          <Text style={[styles.goPro, { fontSize: s(14), lineHeight: s(18), marginTop: s(1), borderBottomWidth: Math.max(1, s(1)) }]}>
            {t('collections.goPro')}
          </Text>
        </View>
        <Image source={CHEVRON} contentFit="contain" style={{ width: s(8), height: s(14) }} />
      </Pressable>}

      <View style={{ marginTop: pro ? s(4) : s(21), paddingHorizontal: s(21), flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {collections.map((collection) => (
          <Pressable
            key={collection.id}
            accessibilityRole="button"
            accessibilityLabel={collection.name}
            onPress={() => router.push({ pathname: '/collections', params: { id: collection.id } })}
            style={{ width: cardW }}>
            <View style={{ width: cardW, height: cardH, borderRadius: cardW * (30 / 171), overflow: 'hidden', gap: 2 }}>
              {[0, 2].map((start) => (
                <View key={start} style={{ height: (cardH - 2) / 2, flexDirection: 'row', gap: 2 }}>
                  {[0, 1].map((offset) => {
                    const source = collection.covers[start + offset];
                    return (
                      <View key={offset} style={{ flex: 1, overflow: 'hidden', backgroundColor: '#E4E4E4' }}>
                        {source ? <Image source={source} contentFit="cover" style={{ width: '100%', height: '100%' }} /> : null}
                      </View>
                    );
                  })}
                </View>
              ))}
              {pro && collection.notice ? (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: s(10),
                    bottom: s(10),
                    height: s(22),
                    paddingHorizontal: s(8),
                    borderRadius: s(11),
                    backgroundColor: '#F5C400',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={[{ fontFamily: sf.semibold, fontWeight: '400', fontSize: s(11), color: palette.text }, androidPillText]}>
                    {collection.notice.kind === 'drops'
                      ? t('collections.priceDrops', { count: collection.notice.count })
                      : t('collections.backInStock', { count: collection.notice.count })}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.boardName, { fontSize: s(12), lineHeight: s(16), marginTop: s(10), textAlign: 'center' }]} numberOfLines={1}>
              {collection.name}
            </Text>
            <Text style={[styles.boardCount, { fontSize: s(10), lineHeight: s(13), marginTop: s(2), textAlign: 'center' }]}>
              {collection.itemIds.length} {collection.itemIds.length === 1 ? 'item' : 'items'}
            </Text>
          </Pressable>
        ))}
        <NewCollection width={cardW} height={cardH} scale={scale} locked={locked} />
      </View>
    </View>
  );
}

function NewCollection({ width, height, scale, locked }: { width: number; height: number; scale: number; locked: boolean }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const nudge = useSharedValue(0);
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: nudge.value }] }));
  const open = () => {
    if (locked) {
      nudge.value = withSequence(
        withTiming(-7, { duration: 70 }),
        withTiming(7, { duration: 70 }),
        withTiming(-5, { duration: 60 }),
        withTiming(4, { duration: 60 }),
        withTiming(0, { duration: 70 }),
      );
      return;
    }
    router.push('/collection-new');
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('collections.new')} onPress={open} style={{ width }}>
      <View
        style={{
          width,
          height,
          borderRadius: width * (30 / 171),
          borderWidth: 1,
          borderColor: '#D5D5D5',
          alignItems: 'center',
          justifyContent: 'center',
          gap: s(8),
        }}>
        <Image source={PLUS} contentFit="contain" style={{ width: s(28), height: s(28) }} />
        <Text style={[styles.newLabel, { fontSize: s(12), lineHeight: s(16) }]}>{t('collections.new')}</Text>
        {locked ? (
          <Animated.View
            style={[
              pillStyle,
              {
                height: s(22),
                borderRadius: s(11),
                paddingHorizontal: s(8),
                backgroundColor: '#2A2A2A',
                flexDirection: 'row',
                alignItems: 'center',
                gap: s(4),
              },
            ]}>
            <Image source={BOLT} contentFit="contain" style={{ width: s(8), height: s(11) }} />
            <Text style={[styles.pro, { fontSize: s(11) }, Platform.OS === 'android' ? androidPillText : { lineHeight: s(14) }]}>
              {t('common.pro')}
            </Text>
          </Animated.View>
        ) : null}
      </View>
    </Pressable>
  );
}

function SavedList({ scale, onUnsave }: { scale: number; onUnsave: (item: MatchItem) => void }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const hearts = useSavedMap();
  useCollections();
  const items = savedWithoutBoard(hearts)
    .map((id) => MATCHES.find((match) => match.id === id))
    .filter((item): item is MatchItem => item != null);

  if (items.length === 0) {
    return (
      <Text style={[styles.empty, { fontSize: s(14), lineHeight: s(20), marginTop: s(40), marginHorizontal: s(22) }]}>
        {t('collections.emptySaved')}
      </Text>
    );
  }

  return (
    <View style={{ marginTop: s(4), paddingHorizontal: s(22), gap: s(12) }}>
      {items.map((item) => {
        const tag = TAG[item.kind];
        const soldOut = Boolean(statusForItem(item.id).soldOut);
        return (
          <View key={item.id} style={{ height: s(78), borderRadius: s(16), backgroundColor: palette.white, borderWidth: 1, borderColor: HAIRLINE }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${formatPrice(item.price)}`}
              onPress={() => router.push({ pathname: '/product', params: { id: item.id } })}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: s(8), paddingRight: s(44) }}>
              <View style={{ width: s(62), height: s(62), borderRadius: s(12), backgroundColor: PHOTO, overflow: 'hidden' }}>
                {soldOut ? (
                  <View style={{ flex: 1, backgroundColor: 'rgba(247, 246, 243, 0.62)', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={[styles.sold, { fontSize: s(10), lineHeight: s(12) }]}>{t('common.soldOut')}</Text>
                  </View>
                ) : null}
              </View>
              <View style={{ flex: 1, marginLeft: s(12) }}>
                <Text style={[styles.store, { fontSize: s(12), lineHeight: s(16) }]} numberOfLines={1}>
                  {item.store}
                </Text>
                <Text style={[styles.itemName, { fontSize: s(14), lineHeight: s(18), marginTop: s(2) }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(8), marginTop: s(4) }}>
                  <Text style={[styles.price, { fontSize: s(14), lineHeight: s(18) }]}>{formatPrice(item.price)}</Text>
                  <View
                    style={{
                      height: s(18),
                      paddingHorizontal: s(8),
                      borderRadius: s(9),
                      backgroundColor: tag.color,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Text style={[styles.tag, { fontSize: s(11) }, Platform.OS === 'android' ? androidPillText : { lineHeight: s(13) }]}>
                      {t(tag.label)}
                    </Text>
                  </View>
                </View>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('collections.unsave', { name: item.name })}
              hitSlop={8}
              onPress={() => onUnsave(item)}
              style={{ position: 'absolute', right: s(14), top: 0, bottom: 0, justifyContent: 'center' }}>
              <Image source={HEART_ON} contentFit="contain" style={{ width: s(18), height: s(18) }} />
            </Pressable>
          </View>
        );
      })}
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
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  segment: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.textMuted,
  },
  bannerCount: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.textSubtle,
  },
  goPro: {
    alignSelf: 'flex-start',
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.text,
    borderBottomColor: GOLD,
  },
  boardName: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.text,
    textAlign: 'center',
  },
  newLabel: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
    textAlign: 'center',
  },
  boardCount: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.textSubtle,
    textAlign: 'center',
  },
  pro: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.white,
  },
  store: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  itemName: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  price: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  tag: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.white,
  },
  empty: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  sold: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: '#8A8A8A',
    textAlign: 'center',
  },
});
