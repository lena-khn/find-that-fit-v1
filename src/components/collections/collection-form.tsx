import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { centeredInput, topInput } from '@/lib/input-text';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import {
  canCreateCollection,
  createCollection,
  deleteCollection,
  findCollection,
  flashCollection,
  FREE_COLLECTION_LIMIT,
  SAVED_ITEMS_ID,
  updateCollection,
  useCollections,
} from '@/lib/collections';
import { formatPrice, MATCHES, type MatchItem, type MatchKind } from '@/lib/matches';
import { closeDeletedCollection, goBack } from '@/lib/navigation';

const HAIRLINE = '#EAEAEA';
const PHOTO = '#B4B4B4';
const COUNTER = '#A3A3A3';
const GREEN = '#60BA6A';
const DELETE = '#D4585E';
const DESC_LIMIT = 120;
const NAME_LIMIT = 40;

const BACK = require('@/assets/images/product/back.png');
const TRASH = require('@/assets/images/product/trash.png');
const HANDLE = require('@/assets/images/product/handle.png');

const TAG: Record<MatchKind, { label: 'matches.exact' | 'matches.closeMatch' | 'matches.similar' | 'matches.dupe'; color: string }> = {
  exact: { label: 'matches.exact', color: '#60B868' },
  close: { label: 'matches.closeMatch', color: '#50B0D8' },
  similar: { label: 'matches.similar', color: '#9CC8FC' },
  dupe: { label: 'matches.dupe', color: '#A870BC' },
};

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

export function CollectionForm() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const editId = first(params.id);
  const existing = editId && editId !== SAVED_ITEMS_ID ? findCollection(editId) : null;
  const editing = Boolean(existing);
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const { savedItemIds } = useCollections();
  const locked = !editing && !canCreateCollection();

  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [selected, setSelected] = useState<string[]>(existing?.itemIds ?? []);
  const [loadedId, setLoadedId] = useState(existing?.id ?? 'new');
  const [confirming, setConfirming] = useState(false);
  if ((existing?.id ?? 'new') !== loadedId) {
    setLoadedId(existing?.id ?? 'new');
    setName(existing?.name ?? '');
    setDescription(existing?.description ?? '');
    setSelected(existing?.itemIds ?? []);
    setConfirming(false);
  }

  const pickerIds = [...(existing?.itemIds ?? [])];
  for (const id of savedItemIds) {
    if (!pickerIds.includes(id)) pickerIds.push(id);
  }
  const items = pickerIds
    .map((id) => MATCHES.find((match) => match.id === id))
    .filter((item): item is MatchItem => item != null);

  const back = () => {
    goBack('/collections');
  };

  const toggle = (id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const save = () => {
    if (locked) {
      router.push('/paywall');
      return;
    }
    const title = name.trim();
    if (!title) return;
    if (existing) {
      updateCollection(existing.id, title, description, selected);
      flashCollection(t('collections.updated'));
      router.replace(`/collections?id=${existing.id}`);
      return;
    }
    const created = createCollection(title, description, selected);
    if (!created) {
      router.push('/paywall');
      return;
    }
    flashCollection(t('collections.created'));
    router.replace(`/collections?id=${created.id}`);
  };

  const remove = () => {
    if (!existing) return;
    deleteCollection(existing.id);
    setConfirming(false);
    closeDeletedCollection(existing.id);
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={{ width: column, flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View
          style={{
            marginTop: Math.max(insets.top + s(8), s(28)),
            marginBottom: s(28),
            height: s(44),
            justifyContent: 'center',
            paddingHorizontal: s(22),
            backgroundColor: palette.background,
          }}>
          <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{editing ? t('collections.edit') : t('collections.new')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={10}
            onPress={back}
            style={{ position: 'absolute', left: s(16), width: s(28), height: s(28), justifyContent: 'center' }}>
            <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
          </Pressable>
          {editing ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('collections.delete')}
              hitSlop={10}
              onPress={() => setConfirming(true)}
              style={{ position: 'absolute', right: s(18), width: s(28), height: s(28), alignItems: 'flex-end', justifyContent: 'center' }}>
              <Image source={TRASH} contentFit="contain" style={{ width: s(20), height: s(20) }} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: s(12) }}>
          <Text style={[styles.label, { fontSize: s(14), lineHeight: s(18), marginTop: s(4), marginHorizontal: s(24) }]}>{t('collections.name')}</Text>
          <View
            style={{
              marginTop: s(16),
              marginHorizontal: s(24),
              height: s(51),
              borderRadius: s(16),
              borderWidth: 1,
              borderColor: HAIRLINE,
              backgroundColor: palette.white,
              justifyContent: 'center',
              paddingHorizontal: s(16),
            }}>
            <TextInput
              value={name}
              onChangeText={(value) => setName(value.slice(0, NAME_LIMIT))}
              maxLength={NAME_LIMIT}
              placeholder={t('collections.namePlaceholder')}
              placeholderTextColor={COUNTER}
              style={[styles.input, centeredInput, { fontSize: s(15) }, webInput]}
            />
          </View>

          <Text style={[styles.label, { fontSize: s(14), lineHeight: s(18), marginTop: s(24), marginHorizontal: s(24) }]}>{t('collections.description')}</Text>
          <View
            style={{
              marginTop: s(16),
              marginHorizontal: s(24),
              height: s(134),
              borderRadius: s(16),
              borderWidth: 1,
              borderColor: HAIRLINE,
              backgroundColor: palette.white,
              paddingHorizontal: s(16),
              paddingTop: s(14),
              paddingBottom: s(28),
            }}>
            <TextInput
              value={description}
              onChangeText={(value) => setDescription(value.slice(0, DESC_LIMIT))}
              maxLength={DESC_LIMIT}
              multiline
              placeholder={t('collections.descriptionPlaceholder')}
              placeholderTextColor={COUNTER}
              style={[styles.input, styles.area, topInput, { fontSize: s(15), lineHeight: s(20) }, webInput]}
            />
            <Text style={[styles.counter, { fontSize: s(12), lineHeight: s(16), right: s(14), bottom: s(10) }]}>
              {description.length}/{DESC_LIMIT}
            </Text>
          </View>

          <Text style={[styles.label, { fontSize: s(14), lineHeight: s(18), marginTop: s(24), marginHorizontal: s(24) }]}>{t('collections.add')}</Text>
          {items.length === 0 ? (
            <Text style={[styles.empty, { fontSize: s(14), lineHeight: s(20), marginTop: s(20), marginHorizontal: s(24) }]}>{t('collections.emptySaved')}</Text>
          ) : (
            <View style={{ marginTop: s(18), paddingHorizontal: s(24), gap: s(15) }}>
              {items.map((item) => (
                <PickerRow key={item.id} item={item} scale={scale} checked={selected.includes(item.id)} onPress={() => toggle(item.id)} />
              ))}
            </View>
          )}
        </ScrollView>

        <View style={{ paddingTop: s(28), backgroundColor: palette.background }}>
          {locked ? (
            <Text style={[styles.lock, { fontSize: s(13), lineHeight: s(18), marginHorizontal: s(36), marginBottom: s(12) }]}>
              {t('collections.freeInclude', { count: FREE_COLLECTION_LIMIT })}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={editing ? t('collections.saveChanges') : t('collections.createCollection')}
            onPress={save}
            style={{
              marginHorizontal: s(41),
              marginBottom: Math.max(s(24), insets.bottom + s(16)),
              height: s(51),
              borderRadius: s(26),
              backgroundColor: palette.text,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.action, { fontSize: s(16), lineHeight: s(20) }]}>
              {editing ? t('collections.saveChanges') : t('collections.createCollection')}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <DeleteSheet
        visible={confirming}
        scale={scale}
        width={column}
        bottom={Math.max(s(16), insets.bottom)}
        onCancel={() => setConfirming(false)}
        onDelete={remove}
      />
    </View>
  );
}

function PickerRow({ item, scale, checked, onPress }: { item: MatchItem; scale: number; checked: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const tag = TAG[item.kind];
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={`${item.name}, ${formatPrice(item.price)}`}
      onPress={onPress}
      style={{
        height: s(78),
        borderRadius: s(16),
        backgroundColor: palette.white,
        borderWidth: 1,
        borderColor: HAIRLINE,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: s(8),
        paddingRight: s(14),
      }}>
      <View style={{ width: s(62), height: s(62), borderRadius: s(12), backgroundColor: PHOTO }} />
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
            <Text style={[styles.tag, { fontSize: s(11), lineHeight: s(13) }]}>{t(tag.label)}</Text>
          </View>
        </View>
      </View>
      <View
        style={{
          width: s(26),
          height: s(26),
          borderRadius: s(13),
          marginLeft: s(10),
          backgroundColor: checked ? GREEN : 'transparent',
          borderWidth: checked ? 0 : 1.5,
          borderColor: '#D0D0D0',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {checked ? (
          <View
            style={{
              width: s(8),
              height: s(4),
              borderLeftWidth: 1.5,
              borderBottomWidth: 1.5,
              borderColor: palette.white,
              transform: [{ rotate: '-45deg' }, { translateY: -s(1) }],
            }}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

function DeleteSheet({
  visible,
  scale,
  width,
  bottom,
  onCancel,
  onDelete,
}: {
  visible: boolean;
  scale: number;
  width: number;
  bottom: number;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <Modal visible={visible} onRequestClose={onCancel} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlayHost}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.dismiss')} onPress={onCancel} style={styles.overlay} />
        <View style={[styles.sheet, { width, borderTopLeftRadius: s(50), borderTopRightRadius: s(50), paddingBottom: bottom + s(20) }]}>
          <View style={{ alignItems: 'center', paddingTop: s(20) }}>
            <Image source={HANDLE} contentFit="fill" style={{ width: s(85), height: s(5) }} />
          </View>
          <Text style={[styles.confirmTitle, { fontSize: s(20), lineHeight: s(26), marginTop: s(28) }]}>{t('collections.deleteTitle')}</Text>
          <Text style={[styles.confirmBody, { fontSize: s(14), lineHeight: s(18), marginTop: s(12) }]}>{t('history.sure')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('collections.delete')}
            onPress={onDelete}
            style={{
              marginTop: s(32),
              marginHorizontal: s(41),
              height: s(51),
              borderRadius: s(26),
              backgroundColor: DELETE,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.action, { fontSize: s(16), lineHeight: s(20) }]}>{t('collections.delete')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.cancel')}
            onPress={onCancel}
            style={{
              marginTop: s(12),
              marginHorizontal: s(41),
              height: s(51),
              borderRadius: s(26),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: '#E4E4E4',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.cancel, { fontSize: s(16), lineHeight: s(20) }]}>{t('common.cancel')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const webInput = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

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
  label: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  input: {
    padding: 0,
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  area: {
    flex: 1,
  },
  counter: {
    position: 'absolute',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: COUNTER,
  },
  empty: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  lock: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  action: {
    fontFamily: sf.semibold,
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
  overlayHost: {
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
  },
  confirmTitle: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  confirmBody: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  cancel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
});
