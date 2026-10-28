import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { topInput } from '@/lib/input-text';
import { androidPillText } from '@/lib/pill-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { deleteItemNote, saveItemNote, useItemNote } from '@/lib/item-notes';
import { formatPrice, type MatchKind } from '@/lib/matches';
import { productDetail } from '@/lib/product-detail';
import { ensureSavedHome } from '@/lib/collections';
import { goBack } from '@/lib/navigation';
import { useSavedMap } from '@/lib/saved-matches';

const PHOTO = '#B4B4B4';
const PILL = '#52B1D9';
const DELETE = '#D4585E';
const DELETE_BORDER = '#F3A3A6';
const DELETE_FILL = '#FDF6F6';
const COUNTER = '#A3A3A3';
const HAIRLINE = '#EAEAEA';
const NOTE_LIMIT = 80;

const BACK = require('@/assets/images/product/back.png');
const HEART = require('@/assets/images/product/heart.png');
const HEART_ON = require('@/assets/images/product/heart-filled.png');
const TRASH = require('@/assets/images/product/trash.png');
const HANDLE = require('@/assets/images/product/handle.png');

const KIND_LABEL = {
  close: 'matches.closeMatch',
  similar: 'matches.similar',
  dupe: 'matches.dupe',
} as const;

export default function NoteScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const productId = Array.isArray(id) ? id[0] : id;
  const detail = productDetail(productId || undefined);
  const savedNote = useItemNote(detail.id);
  const saved = Boolean(useSavedMap()[detail.id]);
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [draft, setDraft] = useState(savedNote);
  const [loadedId, setLoadedId] = useState(detail.id);
  const [confirming, setConfirming] = useState(false);
  if (loadedId !== detail.id) {
    setLoadedId(detail.id);
    setDraft(savedNote);
    setConfirming(false);
  }

  const back = () => {
    goBack({ pathname: '/product', params: { id: detail.id } });
  };

  const save = () => {
    const text = draft.trim();
    saveItemNote(detail.id, text);
    if (!text) {
      back();
      return;
    }
    ensureSavedHome(detail.id);
    router.dismissTo({ pathname: '/product', params: { id: detail.id, noted: '1' } });
  };

  const remove = () => {
    deleteItemNote(detail.id);
    setDraft('');
    setConfirming(false);
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={{ width: column, flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingTop: Math.max(s(28), insets.top + s(8)), paddingHorizontal: s(16) }}>
          <View style={{ height: s(36), justifyContent: 'center' }}>
            <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{t('note.title')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              hitSlop={10}
              onPress={back}
              style={{ position: 'absolute', left: 0, width: s(28), height: s(28), justifyContent: 'center' }}>
              <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
            </Pressable>
          </View>
        </View>

        <View
          style={{
            marginTop: s(40),
            marginHorizontal: s(22),
            minHeight: s(76),
            borderRadius: s(16),
            borderWidth: 1,
            borderColor: HAIRLINE,
            backgroundColor: palette.white,
            padding: s(10),
            flexDirection: 'row',
            alignItems: 'center',
            gap: s(10),
          }}>
          <View style={{ width: s(56), height: s(56), borderRadius: s(10), backgroundColor: PHOTO }} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.store, { fontSize: s(13), lineHeight: s(16) }]} numberOfLines={1}>
              {detail.store}
            </Text>
            <Text style={[styles.name, { fontSize: s(14), lineHeight: s(18), marginTop: s(2) }]} numberOfLines={2}>
              {detail.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(8), marginTop: s(4) }}>
              <Text style={[styles.price, { fontSize: s(15), lineHeight: s(18) }]}>{formatPrice(detail.price)}</Text>
              <View
                style={{
                  height: s(18),
                  paddingHorizontal: s(8),
                  borderRadius: s(9),
                  backgroundColor: PILL,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={[styles.pill, { fontSize: s(11) }, Platform.OS === 'android' ? androidPillText : { lineHeight: s(14) }]}>
                  {detail.kind === 'exact' ? t('matches.exactMatch') : t(KIND_LABEL[detail.kind])}
                </Text>
              </View>
            </View>
          </View>
          <Image source={saved ? HEART_ON : HEART} contentFit="contain" style={{ width: s(20), height: s(20) }} />
        </View>

        <Text style={[styles.label, { fontSize: s(15), lineHeight: s(20), marginTop: s(26), marginHorizontal: s(22) }]}>{t('note.label')}</Text>
        <View
          style={{
            marginTop: s(12),
            marginHorizontal: s(22),
            height: s(104),
            borderRadius: s(16),
            borderWidth: 1,
            borderColor: HAIRLINE,
            backgroundColor: palette.white,
            paddingHorizontal: s(14),
            paddingTop: s(14),
            paddingBottom: s(28),
          }}>
          <TextInput
            value={draft}
            onChangeText={(value) => setDraft(value.slice(0, NOTE_LIMIT))}
            maxLength={NOTE_LIMIT}
            multiline
            placeholder={t('note.placeholder')}
            placeholderTextColor={COUNTER}
            style={[styles.input, topInput, { fontSize: s(15), lineHeight: s(20) }]}
          />
          <Text style={[styles.counter, { fontSize: s(12), lineHeight: s(16), right: s(14), bottom: s(10) }]}>
            {draft.length}/{NOTE_LIMIT}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('note.delete')}
          onPress={() => setConfirming(true)}
          style={{
            alignSelf: 'flex-end',
            marginTop: s(12),
            marginRight: s(22),
            height: s(32),
            paddingHorizontal: s(14),
            borderRadius: s(16),
            borderWidth: 1,
            borderColor: DELETE_BORDER,
            backgroundColor: DELETE_FILL,
            flexDirection: 'row',
            alignItems: 'center',
            gap: s(6),
          }}>
          <Image source={TRASH} contentFit="contain" style={{ width: s(16), height: s(16) }} />
          <Text style={[styles.deleteLabel, { fontSize: s(14), lineHeight: s(18) }]}>{t('note.delete')}</Text>
        </Pressable>

        <View style={{ flex: 1 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('note.save')}
          onPress={save}
          style={{
            marginHorizontal: s(22),
            marginBottom: pinnedBottom(scale, insets.bottom, 22),
            height: s(51),
            borderRadius: s(26),
            backgroundColor: palette.text,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={[styles.save, { fontSize: s(16), lineHeight: s(20) }]}>{t('common.save')}</Text>
        </Pressable>
      </KeyboardAvoidingView>

      <DeleteNoteSheet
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

function DeleteNoteSheet({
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
          <Text style={[styles.confirmTitle, { fontSize: s(20), lineHeight: s(26), marginTop: s(28) }]}>{t('note.deleteTitle')}</Text>
          <Text style={[styles.confirmBody, { fontSize: s(14), lineHeight: s(18), marginTop: s(12) }]}>{t('history.sure')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('note.deleteAction')}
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
            <Text style={[styles.save, { fontSize: s(16), lineHeight: s(20) }]}>{t('note.deleteAction')}</Text>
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
  store: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  name: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  price: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  pill: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.white,
  },
  label: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  input: {
    flex: 1,
    padding: 0,
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
    textAlignVertical: 'top',
  },
  counter: {
    position: 'absolute',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: COUNTER,
  },
  deleteLabel: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: DELETE,
  },
  save: {
    fontFamily: sf.semibold,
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
