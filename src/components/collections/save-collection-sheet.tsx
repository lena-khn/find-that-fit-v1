import { Image } from '@/components/sharp-image';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { centeredInput } from '@/lib/input-text';
import { androidPillText } from '@/lib/pill-text';
import {
  canCreateCollection,
  collectionForProduct,
  createCollection,
  saveProduct,
  useCollections,
  type Collection,
} from '@/lib/collections';

const PLUS = require('@/assets/images/product/plus.png');
const BOLT = require('@/assets/images/matches/bolt.png');

export function SaveCollectionSheet({
  visible,
  productId,
  scale,
  width,
  bottom,
  onClose,
  onSaved,
}: {
  visible: boolean;
  productId: string | null;
  scale: number;
  width: number;
  bottom: number;
  onClose: () => void;
  onSaved: (result: { id: string; name: string }) => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const { collections } = useCollections();
  const [selected, setSelected] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);
  const [draft, setDraft] = useState('');
  const nudge = useSharedValue(0);
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: nudge.value }] }));
  const locked = !canCreateCollection();

  useEffect(() => {
    if (!visible || !productId) return;
    setSelected(collectionForProduct(productId)?.id ?? null);
    setNaming(false);
    setDraft('');
  }, [visible, productId]);

  const jiggle = () => {
    nudge.value = withSequence(
      withTiming(-7, { duration: 70 }),
      withTiming(7, { duration: 70 }),
      withTiming(-5, { duration: 60 }),
      withTiming(4, { duration: 60 }),
      withTiming(0, { duration: 70 }),
    );
  };

  const onNew = () => {
    if (locked) {
      jiggle();
      return;
    }
    setNaming(true);
  };

  const create = () => {
    const collection = createCollection(draft);
    if (!collection) return;
    setSelected(collection.id);
    setNaming(false);
    setDraft('');
  };

  const done = () => {
    if (!productId) return;
    if (naming) {
      create();
      return;
    }
    onSaved(saveProduct(productId, selected));
    onClose();
  };

  return (
    <Modal visible={visible} onRequestClose={onClose} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.host}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.dismiss')} onPress={onClose} style={styles.overlay} />
        <View style={[styles.sheet, { width, borderTopLeftRadius: s(50), borderTopRightRadius: s(50), paddingBottom: bottom + s(20) }]}>
          <Text style={[styles.title, { fontSize: s(22), lineHeight: s(28), marginTop: s(36), marginHorizontal: s(22) }]}>
            {t('matches.save')}
          </Text>
          <View style={{ marginTop: s(18), gap: s(12), paddingHorizontal: s(22) }}>
            {collections.map((collection) => (
              <CollectionRow
                key={collection.id}
                collection={collection}
                selected={selected === collection.id}
                s={s}
                onPress={() => setSelected((current) => (current === collection.id ? null : collection.id))}
              />
            ))}
            {naming ? (
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={t('collections.namePlaceholder')}
                placeholderTextColor="#A3A3A3"
                autoFocus
                style={[
                  styles.input,
                  centeredInput,
                  {
                    height: s(52),
                    borderRadius: s(14),
                    paddingHorizontal: s(14),
                    fontSize: s(15),
                  },
                ]}
              />
            ) : (
              <Pressable accessibilityRole="button" onPress={onNew} style={[styles.newRow, { minHeight: s(72), gap: s(12) }]}>
                <View
                  style={{
                    width: s(56),
                    height: s(56),
                    borderRadius: s(14),
                    borderWidth: 1,
                    borderColor: '#E4E4E4',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: palette.white,
                  }}>
                  <Image source={PLUS} contentFit="contain" style={{ width: s(18), height: s(18) }} />
                </View>
                <Text style={[styles.newLabel, { fontSize: s(15), lineHeight: s(20) }]}>{t('collections.new')}</Text>
                {locked ? (
                  <Animated.View style={[styles.pro, pillStyle, { height: s(24), borderRadius: s(12), paddingHorizontal: s(8), gap: s(4) }]}>
                    <Image source={BOLT} contentFit="contain" style={{ width: s(10), height: s(12) }} />
                    <Text
                      style={[
                        styles.proLabel,
                        { fontSize: s(12) },
                        Platform.OS === 'android' ? androidPillText : { lineHeight: s(16) },
                      ]}>
                      {t('common.pro')}
                    </Text>
                  </Animated.View>
                ) : null}
              </Pressable>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={done}
            style={{
              marginTop: s(28),
              marginHorizontal: s(22),
              height: s(51),
              borderRadius: s(26),
              backgroundColor: palette.text,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.done, { fontSize: s(16) }]}>{naming ? t('common.create') : t('common.done')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={{
              marginTop: s(12),
              marginHorizontal: s(22),
              height: s(51),
              borderRadius: s(26),
              borderWidth: 1,
              borderColor: '#E4E4E4',
              backgroundColor: palette.white,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.cancel, { fontSize: s(16) }]}>{t('common.cancel')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function CollectionRow({
  collection,
  selected,
  s,
  onPress,
}: {
  collection: Collection;
  selected: boolean;
  s: (value: number) => number;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const count = collection.itemIds.length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        minHeight: s(80),
        borderRadius: s(16),
        backgroundColor: palette.background,
        paddingHorizontal: s(12),
        paddingVertical: s(12),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(12),
        borderWidth: 1.5,
        borderColor: selected ? palette.text : 'transparent',
      }}>
      <Cover sources={collection.covers} size={s(56)} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { fontSize: s(15), lineHeight: s(20) }]} numberOfLines={1}>
          {collection.name}
        </Text>
        <Text style={[styles.count, { fontSize: s(13), lineHeight: s(17), marginTop: s(2) }]}>
          {count === 1 ? t('history.item', { count }) : t('history.items', { count })}
        </Text>
      </View>
    </Pressable>
  );
}

function Cover({ sources, size }: { sources: number[]; size: number }) {
  const cell = (size - 2) / 2;
  const tiles = [0, 1, 2, 3];
  return (
    <View style={{ width: size, height: size, borderRadius: 10, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}>
      {tiles.map((index) =>
        sources[index] ? (
          <Image key={index} source={sources[index]} contentFit="cover" style={{ width: cell, height: cell }} />
        ) : (
          <View key={index} style={{ width: cell, height: cell, backgroundColor: '#E4E4E4' }} />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(70, 70, 70, 0.45)',
  },
  sheet: {
    backgroundColor: palette.white,
    maxHeight: '86%',
  },
  title: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  name: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  count: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  newRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  newLabel: {
    flex: 1,
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.text,
  },
  pro: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
  },
  proLabel: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.white,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E4E4E4',
    backgroundColor: palette.white,
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  done: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  cancel: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.text,
  },
});
