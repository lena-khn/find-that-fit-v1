import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { SAVED_ITEMS_ID, statusForItem, type Collection } from '@/lib/collections';
import { useProfile } from '@/lib/profile';
import { useItemNote } from '@/lib/item-notes';
import { formatPrice, MATCHES, type MatchItem } from '@/lib/matches';

const PHOTO = '#B4B4B4';
const GREEN = '#60BA6A';
const NOTE = '#D9D9D9';
const EDIT = require('@/assets/images/collections/edit.png');
const PLUS = require('@/assets/images/collections/plus.png');
const BACK = require('@/assets/images/product/back.png');
const HEART_ON = require('@/assets/images/product/heart-filled.png');

const cardShadow = Platform.select({
  web: { boxShadow: '1px 3px 5px rgba(0, 0, 0, 0.1)' },
  default: {
    shadowColor: '#000000',
    shadowOffset: { width: 1, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
  },
}) as ViewStyle;

export function CollectionDetail({
  collection,
  scale,
  column,
  top,
  bottomPad,
  onBack,
  onUnsave,
}: {
  collection: Collection;
  scale: number;
  column: number;
  top: number;
  bottomPad: number;
  onBack: () => void;
  onUnsave: (item: MatchItem) => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const board = collection.id !== SAVED_ITEMS_ID;
  const free = useProfile().plan === 'Free';
  const gap = s(12);
  const cardW = (column - s(22) * 2 - gap) / 2;
  const items = collection.itemIds
    .map((id) => MATCHES.find((match) => match.id === id))
    .filter((item): item is MatchItem => item != null);

  const openEditor = () => {
    router.push({ pathname: '/collection-new', params: { id: collection.id } });
  };

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          marginTop: top,
          marginBottom: s(28),
          paddingHorizontal: s(22),
          height: s(34),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: palette.background,
        }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} hitSlop={10} onPress={onBack}>
          <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
        </Pressable>
        <CoverCollage covers={collection.covers} width={s(30)} height={s(30)} radius={s(8)} />
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottomPad }}>
      <View style={{ paddingHorizontal: s(22), flexDirection: 'row', alignItems: 'flex-start' }}>
        <CoverCollage covers={collection.covers} width={s(171)} height={s(168)} radius={s(30)} />
        <View style={{ flex: 1, marginLeft: s(21), paddingTop: s(16) }}>
          <Text style={[styles.name, { fontSize: s(18), lineHeight: s(22) }]} numberOfLines={2}>
            {collection.name}
          </Text>
          <Text style={[styles.count, { fontSize: s(12), lineHeight: s(16), marginTop: s(6) }]}>
            {collection.itemIds.length === 1
              ? t('history.item', { count: collection.itemIds.length })
              : t('history.items', { count: collection.itemIds.length })}
          </Text>
          {collection.description ? (
            <Text style={[styles.description, { fontSize: s(13), lineHeight: s(17), marginTop: s(10) }]}>{collection.description}</Text>
          ) : null}
          {board ? (
            <View style={{ flexDirection: 'row', gap: s(8), marginTop: s(16) }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('collections.edit')}
                onPress={openEditor}
                style={{
                  height: s(28),
                  paddingHorizontal: s(12),
                  borderRadius: s(14),
                  backgroundColor: palette.white,
                  borderWidth: 1,
                  borderColor: '#E4E4E4',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: s(5),
                }}>
                <Image source={EDIT} contentFit="contain" style={{ width: s(13), height: s(13) }} />
                <Text style={[styles.editLabel, { fontSize: s(12), lineHeight: s(16) }]}>{t('common.edit')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('collections.add')}
                onPress={openEditor}
                style={{
                  height: s(28),
                  paddingHorizontal: s(12),
                  borderRadius: s(14),
                  backgroundColor: palette.text,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: s(5),
                }}>
                <Image source={PLUS} contentFit="contain" tintColor={palette.white} style={{ width: s(11), height: s(11) }} />
                <Text style={[styles.addLabel, { fontSize: s(12), lineHeight: s(16) }]}>{t('common.add')}</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ marginTop: s(40), paddingHorizontal: s(22), flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {items.map((item) => (
          <BoardCard
            key={item.id}
            item={item}
            width={cardW}
            scale={scale}
            discount={free ? undefined : statusForItem(item.id).discount}
            soldOut={Boolean(statusForItem(item.id).soldOut)}
            fromBoard={board}
            onUnsave={() => onUnsave(item)}
          />
        ))}
      </View>
      </ScrollView>
    </View>
  );
}

function CoverCollage({ covers, width, height, radius }: { covers: number[]; width: number; height: number; radius: number }) {
  return (
    <View style={{ width, height, borderRadius: radius, overflow: 'hidden', gap: 2 }}>
      {[0, 2].map((start) => (
        <View key={start} style={{ height: (height - 2) / 2, flexDirection: 'row', gap: 2 }}>
          {[0, 1].map((offset) => {
            const source = covers[start + offset];
            return (
              <View key={offset} style={{ flex: 1, overflow: 'hidden', backgroundColor: '#E4E4E4' }}>
                {source ? <Image source={source} contentFit="cover" style={{ width: '100%', height: '100%' }} /> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function BoardCard({
  item,
  width,
  scale,
  discount,
  soldOut,
  fromBoard,
  onUnsave,
}: {
  item: MatchItem;
  width: number;
  scale: number;
  discount?: string;
  soldOut: boolean;
  fromBoard: boolean;
  onUnsave: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const note = useItemNote(item.id);
  return (
    <View style={[{ width, borderRadius: s(26), backgroundColor: palette.white }, cardShadow]}>
      <View pointerEvents="none" style={{ borderRadius: s(26), overflow: 'hidden', padding: s(6), paddingBottom: s(12) }}>
        <View style={{ height: s(132), borderRadius: s(18), backgroundColor: PHOTO, overflow: 'hidden' }}>
          {discount ? (
            <View
              style={{
                position: 'absolute',
                top: s(8),
                left: s(8),
                height: s(18),
                paddingHorizontal: s(8),
                borderRadius: s(9),
                backgroundColor: GREEN,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text style={[styles.discount, { fontSize: s(11), lineHeight: s(13) }]}>{discount}</Text>
            </View>
          ) : null}
          {soldOut ? (
            <View style={styles.sold}>
              <Text style={[styles.soldLabel, { fontSize: s(13), lineHeight: s(16) }]}>{t('common.soldOut')}</Text>
            </View>
          ) : null}
        </View>
        <View style={{ paddingHorizontal: s(8), marginTop: s(8) }}>
          <Text style={[styles.store, { fontSize: s(12), lineHeight: s(16) }]} numberOfLines={1}>
            {item.store}
          </Text>
          <Text style={[styles.product, { fontSize: s(13), lineHeight: s(17), marginTop: s(2) }]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={[styles.product, { fontSize: s(13), lineHeight: s(17), marginTop: s(2) }]}>{formatPrice(item.price)}</Text>
          {note ? (
            <View
              style={{
                marginTop: s(10),
                height: s(26),
                borderRadius: s(8),
                backgroundColor: NOTE,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: s(8),
              }}>
              <Text style={[styles.note, { fontSize: s(11), lineHeight: s(14) }]} numberOfLines={1}>
                {note}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${formatPrice(item.price)}`}
        onPress={() => router.push({ pathname: '/product', params: { id: item.id } })}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: s(26) }}
      />
      {note ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('note.forItem', { name: item.name })}
          onPress={() => router.push({ pathname: '/note', params: { id: item.id } })}
          style={{ position: 'absolute', left: s(14), right: s(14), bottom: s(12), height: s(26) }}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={fromBoard ? t('collections.remove', { name: item.name }) : t('collections.unsave', { name: item.name })}
        hitSlop={8}
        onPress={onUnsave}
        style={{ position: 'absolute', top: s(14), right: s(14), width: s(22), height: s(22), alignItems: 'center', justifyContent: 'center' }}>
        <Image source={HEART_ON} contentFit="contain" style={{ width: s(16), height: s(16) }} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  name: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  count: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.textSubtle,
  },
  description: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.textMuted,
  },
  editLabel: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.text,
  },
  addLabel: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.white,
  },
  store: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  product: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  discount: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.white,
  },
  sold: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(247, 246, 243, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  soldLabel: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  note: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#4A4A4A',
  },
});
