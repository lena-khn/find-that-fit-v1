import { useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from '@/components/sharp-image';
import { useTranslation } from 'react-i18next';

import { ScreenGrid } from '@/components/screen-grid';
import { SettingsHeader } from '@/components/settings/ui';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { returnTo } from '@/lib/navigation';
import { useProfile } from '@/lib/profile';

const SENT = require('@/assets/images/support/sent.png');
const OPTIONAL = '#A0A0A0';

export default function SupportSentScreen() {
  const { t } = useTranslation();
  const profile = useProfile();
  const params = useLocalSearchParams<{ email?: string | string[] }>();
  const paramEmail = Array.isArray(params.email) ? params.email[0] : params.email;
  const email = paramEmail || profile.email;
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <ScreenGrid scale={scale} />
        <SettingsHeader title={t('support.title')} scale={scale} top={Math.max(insets.top + s(8), s(36))} fallback="/support" />
        <View style={styles.center}>
          <Image source={SENT} contentFit="contain" style={{ width: s(68), height: s(68) }} />
          <Text style={[styles.title, { fontSize: s(24), lineHeight: s(30), marginTop: s(28) }]}>{t('support.sent')}</Text>
          <Text
            style={[
              styles.body,
              { fontSize: s(13), lineHeight: s(18), marginTop: s(14), maxWidth: s(280) },
            ]}>
            {t('support.sentBody', { email })}
          </Text>
        </View>
        <View
          style={{
            paddingTop: s(CONTENT_GAP),
            paddingBottom: pinnedBottom(scale, insets.bottom),
            paddingHorizontal: s(40),
            gap: s(8),
          }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('support.backToHelp')}
            onPress={() => returnTo('/help')}
            style={({ pressed }) => [styles.primary, { height: s(51), borderRadius: s(26) }, pressed && styles.pressed]}>
            <Text style={[styles.primaryLabel, { fontSize: s(16), lineHeight: s(20) }]}>{t('support.backToHelp')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('support.goHome')}
            onPress={() => returnTo('/home')}
            style={({ pressed }) => [
              styles.secondary,
              { height: s(51), borderRadius: s(26) },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.secondaryLabel, { fontSize: s(16), lineHeight: s(20) }]}>{t('support.goHome')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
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
    color: OPTIONAL,
  },
  primary: {
    backgroundColor: palette.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  secondary: {
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: '#E6E6E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryLabel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  pressed: {
    opacity: 0.86,
  },
});
