import { Image } from '@/components/sharp-image';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';

const HANDLE = require('@/assets/images/product/handle.png');
const LOGOUT = require('@/assets/images/profile/logout.png');

const DANGER = '#D4585E';
const BODY = '#8A8A8A';

export function LogoutSheet({
  visible,
  scale,
  width,
  bottom,
  onStay,
  onLogout,
}: {
  visible: boolean;
  scale: number;
  width: number;
  bottom: number;
  onStay: () => void;
  onLogout: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;

  return (
    <Modal visible={visible} onRequestClose={onStay} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.host}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('logout.stay')} onPress={onStay} style={styles.overlay} />
        <View
          style={[
            styles.sheet,
            {
              width,
              borderTopLeftRadius: s(40),
              borderTopRightRadius: s(40),
              paddingBottom: bottom,
            },
          ]}>
          <View style={{ alignItems: 'center', paddingTop: s(16) }}>
            <Image source={HANDLE} contentFit="fill" style={{ width: s(85), height: s(5) }} />
          </View>
          <Image
            source={LOGOUT}
            contentFit="contain"
            tintColor={DANGER}
            accessible={false}
            style={{ width: s(28), height: s(28), alignSelf: 'center', marginTop: s(28) }}
          />
          <Text style={[styles.title, { fontSize: s(22), lineHeight: s(28), marginTop: s(16), marginHorizontal: s(28) }]}>
            {t('logout.title')}
          </Text>
          <Text style={[styles.body, { fontSize: s(13), lineHeight: s(18), marginTop: s(10), marginHorizontal: s(36) }]}>
            {t('logout.body')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('logout.confirm')}
            onPress={onLogout}
            style={({ pressed }) => [
              styles.button,
              { marginTop: s(28), marginHorizontal: s(41), height: s(51), borderRadius: s(26), backgroundColor: DANGER },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.confirm, { fontSize: s(16), lineHeight: s(20) }]}>{t('logout.confirm')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('logout.stay')}
            onPress={onStay}
            style={({ pressed }) => [
              styles.button,
              {
                marginTop: s(8),
                marginHorizontal: s(41),
                height: s(51),
                borderRadius: s(26),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: '#E4E4E4',
              },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.stay, { fontSize: s(16), lineHeight: s(20) }]}>{t('logout.stay')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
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
  body: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: BODY,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirm: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  stay: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  pressed: {
    opacity: 0.86,
  },
});
