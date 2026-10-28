import { Image } from '@/components/sharp-image';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';

const HANDLE = require('@/assets/images/product/handle.png');

export function UnsaveSheet({
  visible,
  scale,
  width,
  bottom,
  title,
  action,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  scale: number;
  width: number;
  bottom: number;
  title?: string;
  action?: string;
  onCancel: () => void;
  onConfirm: () => void;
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
          <Text style={[styles.confirmTitle, { fontSize: s(20), lineHeight: s(26), marginTop: s(28) }]}>
            {title ?? t('collections.unsaveTitle')}
          </Text>
          <Text style={[styles.confirmBody, { fontSize: s(14), lineHeight: s(18), marginTop: s(12) }]}>{t('history.sure')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action ?? t('collections.unsaveAction')}
            onPress={onConfirm}
            style={{
              marginTop: s(32),
              marginHorizontal: s(41),
              height: s(51),
              borderRadius: s(26),
              backgroundColor: palette.text,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.confirmAction, { fontSize: s(16), lineHeight: s(20) }]}>{action ?? t('collections.unsaveAction')}</Text>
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
  confirmAction: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  cancel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
});
