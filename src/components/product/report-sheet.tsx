import { Image } from '@/components/sharp-image';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { topInput } from '@/lib/input-text';
import { CONTENT_GAP } from '@/lib/screen-gap';
import type { MatchKind } from '@/lib/matches';

const PHOTO = '#B4B4B4';
const GREEN = '#60BA6A';
const MUTED = '#8A8A8A';
const LINE = '#EAEAEA';
const RING = '#C8C8C8';

const HANDLE = require('@/assets/images/product/handle.png');
const DISMISS = require('@/assets/images/matches/dismiss.png');

const MARKED = {
  exact: 'report.exact',
  close: 'report.close',
  similar: 'report.similar',
  dupe: 'report.dupe',
} as const;

const REASONS = [
  { id: 'notSame', label: 'report.notSame' },
  { id: 'colour', label: 'report.colour' },
  { id: 'soldOut', label: 'report.soldOut' },
  { id: 'price', label: 'report.price' },
  { id: 'link', label: 'report.link' },
  { id: 'other', label: 'report.other' },
] as const;

type Reason = (typeof REASONS)[number]['id'];

export function ReportMatchSheet({
  visible,
  scale,
  width,
  bottom,
  name,
  store,
  kind,
  onClose,
}: {
  visible: boolean;
  scale: number;
  width: number;
  bottom: number;
  name: string;
  store: string;
  kind: MatchKind;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const [reason, setReason] = useState<Reason | null>(null);
  const [extra, setExtra] = useState('');
  const [sent, setSent] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) return;
    setReason(null);
    setExtra('');
    setSent(false);
    if (timer.current) clearTimeout(timer.current);
  }, [visible]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const submit = () => {
    if (!reason || sent) return;
    setSent(true);
    timer.current = setTimeout(onClose, 1100);
  };

  return (
    <Modal visible={visible} onRequestClose={onClose} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.host}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.dismiss')} onPress={onClose} style={styles.overlay} />
        <View style={[styles.sheet, { width, maxHeight: '88%', borderTopLeftRadius: s(50), borderTopRightRadius: s(50), paddingBottom: bottom + s(16) }]}>
          <View style={{ alignItems: 'center', paddingTop: s(20) }}>
            <Image source={HANDLE} contentFit="fill" style={{ width: s(85), height: s(5) }} />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            hitSlop={12}
            onPress={onClose}
            style={{ position: 'absolute', top: s(26), right: s(22), width: s(14), height: s(14) }}>
            <Image source={DISMISS} contentFit="contain" style={{ width: s(14), height: s(14) }} />
          </Pressable>
          <Text style={[styles.title, { fontSize: s(20), lineHeight: s(26), marginTop: s(28), marginBottom: s(CONTENT_GAP) }]}>{t('report.title')}</Text>

          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(14), marginTop: s(10), marginHorizontal: s(22) }}>
              <View style={{ width: s(56), height: s(56), borderRadius: s(10), backgroundColor: PHOTO }} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.marked, { fontSize: s(13), lineHeight: s(17) }]}>{t(MARKED[kind])}</Text>
                <Text style={[styles.product, { fontSize: s(15), lineHeight: s(20), marginTop: s(4) }]}>
                  {name} · {store}
                </Text>
              </View>
            </View>

            <Text style={[styles.heading, { fontSize: s(15), lineHeight: s(20), marginTop: s(32), marginHorizontal: s(22) }]}>
              {t('report.wrong')}
            </Text>
            <View style={{ marginTop: s(12) }}>
              {REASONS.map((item) => {
                const selected = reason === item.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setReason(item.id)}
                    style={{
                      minHeight: s(52),
                      paddingHorizontal: s(22),
                      paddingVertical: s(8),
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}>
                    <Text style={[styles.reason, { flex: 1, fontSize: s(15), lineHeight: s(20) }]}>{t(item.label)}</Text>
                    <View
                      style={{
                        width: s(22),
                        height: s(22),
                        borderRadius: s(11),
                        backgroundColor: selected ? GREEN : palette.white,
                        borderWidth: selected ? 0 : 1.5,
                        borderColor: RING,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      {selected ? <Check size={s(10)} color={palette.white} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.heading, { fontSize: s(15), lineHeight: s(20), marginTop: s(28), marginHorizontal: s(22) }]}>
              {t('report.optional')}
            </Text>
            <TextInput
              value={extra}
              onChangeText={setExtra}
              multiline
              placeholder={t('report.placeholder')}
              placeholderTextColor="#A3A3A3"
              style={[
                styles.extra,
                topInput,
                {
                  marginTop: s(14),
                  marginHorizontal: s(22),
                  height: s(108),
                  borderRadius: s(14),
                  paddingHorizontal: s(14),
                  paddingTop: s(12),
                  fontSize: s(14),
                  lineHeight: s(19),
                },
              ]}
            />
            <Text style={[styles.footer, { fontSize: s(12), lineHeight: s(16), marginTop: s(18), marginHorizontal: s(28), marginBottom: s(22) }]}>
              {t('report.train')}
            </Text>
          </ScrollView>

          <View style={{ flexDirection: 'row', gap: s(12), marginHorizontal: s(22), marginTop: s(20) }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.cancel')}
              onPress={onClose}
              style={{
                flex: 1,
                height: s(50),
                borderRadius: s(25),
                borderWidth: 1.5,
                borderColor: palette.text,
                backgroundColor: palette.white,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text style={[styles.cancel, { fontSize: s(15), lineHeight: s(20) }]}>{t('common.cancel')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={sent ? t('report.sent') : t('report.submit')}
              accessibilityState={{ disabled: !reason || sent }}
              onPress={submit}
              style={{
                flex: 1.15,
                height: s(50),
                borderRadius: s(25),
                backgroundColor: palette.text,
                opacity: reason || sent ? 1 : 0.4,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: s(8),
              }}>
              <Text style={[styles.submit, { fontSize: s(15), lineHeight: s(20) }]}>{sent ? t('report.sent') : t('report.submit')}</Text>
              {sent ? (
                <View
                  style={{
                    width: s(18),
                    height: s(18),
                    borderRadius: s(9),
                    backgroundColor: GREEN,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Check size={s(8)} color={palette.white} />
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Check({ size, color }: { size: number; color: string }) {
  return (
    <View
      style={{
        width: size,
        height: size * 0.55,
        borderLeftWidth: 1.6,
        borderBottomWidth: 1.6,
        borderColor: color,
        transform: [{ rotate: '-45deg' }],
        marginTop: -size * 0.12,
      }}
    />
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
  },
  title: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  marked: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
  product: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  heading: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  reason: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  extra: {
    backgroundColor: palette.background,
    borderWidth: 1,
    borderColor: LINE,
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
    textAlignVertical: 'top',
  },
  footer: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#777777',
  },
  cancel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  submit: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
});
