import { Image } from '@/components/sharp-image';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { FREE_DAILY_SEARCHES, hoursUntilReset } from '@/lib/search-quota';

const HANDLE = require('@/assets/images/product/handle.png');
const CLOCK = require('@/assets/images/states/clock.png');

const BODY = '#8A8A8A';
const STROKE = '#E4E4E4';

export function FreeLimitSheet({
  visible,
  scale,
  width,
  bottom,
  onPlans,
  onWait,
}: {
  visible: boolean;
  scale: number;
  width: number;
  bottom: number;
  onPlans: () => void;
  onWait: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const hours = hoursUntilReset();
  const body = t(hours === 1 ? 'states.limitBodyOne' : 'states.limitBody', { hours });

  return (
    <Modal visible={visible} onRequestClose={onWait} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.host}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('states.wait')} onPress={onWait} style={styles.overlay} />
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
            source={CLOCK}
            contentFit="contain"
            accessible={false}
            style={{ width: s(36), height: s(36), alignSelf: 'center', marginTop: s(28) }}
          />
          <Text style={[styles.title, { fontSize: s(22), lineHeight: s(28), marginTop: s(16), marginHorizontal: s(32) }]}>
            {t('states.limitTitle', { count: FREE_DAILY_SEARCHES })}
          </Text>
          <Text style={[styles.body, { fontSize: s(13), lineHeight: s(18), marginTop: s(10), marginHorizontal: s(36) }]}>{body}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('states.seePlans')}
            onPress={onPlans}
            style={({ pressed }) => [
              styles.button,
              { marginTop: s(28), marginHorizontal: s(41), height: s(51), borderRadius: s(26), backgroundColor: palette.text },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.primary, { fontSize: s(16), lineHeight: s(20) }]}>{t('states.seePlans')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('states.wait')}
            onPress={onWait}
            style={({ pressed }) => [
              styles.button,
              {
                marginTop: s(8),
                marginHorizontal: s(41),
                height: s(51),
                borderRadius: s(26),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: STROKE,
              },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.secondary, { fontSize: s(16), lineHeight: s(20) }]}>{t('states.wait')}</Text>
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
  primary: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  secondary: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  pressed: {
    opacity: 0.86,
  },
});
