import { Image, type ImageSource } from '@/components/sharp-image';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ScreenGrid } from '@/components/screen-grid';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { enterMainApp } from '@/lib/navigation';

const LOGO_WIDTH = 176;
const LOGO_HEIGHT = LOGO_WIDTH * (91 / 570);

const ROWS: { icon: ImageSource; title: 'permissions.camera' | 'permissions.photos' | 'permissions.notifications'; body: 'permissions.cameraBody' | 'permissions.photosBody' | 'permissions.notificationsBody' }[] = [
  {
    icon: require('@/assets/images/quick-permissions/camera.png'),
    title: 'permissions.camera',
    body: 'permissions.cameraBody',
  },
  {
    icon: require('@/assets/images/quick-permissions/photos.png'),
    title: 'permissions.photos',
    body: 'permissions.photosBody',
  },
  {
    icon: require('@/assets/images/quick-permissions/notifications.png'),
    title: 'permissions.notifications',
    body: 'permissions.notificationsBody',
  },
];

export default function QuickPermissionsScreen() {
  const { t } = useTranslation();
  const { scale, frameWidth, originX, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  return (
    <View style={styles.screen}>
      <View style={{ width: frameWidth, flex: 1, marginLeft: originX }}>
        <ScreenGrid scale={scale} />
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: Math.max(insets.top + s(12), s(108)),
            paddingBottom: s(CONTENT_GAP),
            paddingHorizontal: s(76),
          }}>
          <Image
            source={require('@/assets/images/quick-permissions/logo.png')}
            contentFit="contain"
            accessibilityLabel="FindThatFit"
            style={{ alignSelf: 'center', width: s(LOGO_WIDTH), height: s(LOGO_HEIGHT) }}
          />
          <Text style={[styles.title, { marginTop: s(144), fontSize: s(30), lineHeight: s(36) }]}>{t('permissions.title')}</Text>
          <Text
            style={[
              styles.subtitle,
              {
                marginTop: s(6),
                fontSize: s(13),
                lineHeight: s(18),
                marginHorizontal: Platform.OS === 'android' ? -s(12) : 0,
              },
            ]}>
            {t('permissions.body')}
          </Text>
          <View style={{ marginTop: s(40), gap: s(12) }}>
            {ROWS.map((row) => (
              <View key={row.title} style={[styles.row, { gap: s(14) }]}>
                <Image source={row.icon} contentFit="contain" accessible={false} style={{ width: s(24), height: s(24) }} />
                <View style={{ gap: s(4), flex: 1 }}>
                  <Text style={[styles.rowTitle, { fontSize: s(16), lineHeight: s(20) }]}>{t(row.title)}</Text>
                  <Text style={[styles.rowBody, { fontSize: s(13), lineHeight: s(18) }]}>{t(row.body)}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
        <View
          style={{
            paddingHorizontal: s(40),
            paddingTop: s(CONTENT_GAP),
            paddingBottom: pinnedBottom(scale, insets.bottom, 30),
            gap: s(12),
          }}>
          <Pressable
            accessibilityRole="button"
            onPress={enterMainApp}
            style={({ pressed }) => [
              styles.primary,
              { height: s(51), borderRadius: s(26) },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.primaryLabel, { fontSize: s(16) }]}>{t('permissions.allow')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={enterMainApp}
            style={({ pressed }) => [
              styles.secondary,
              { height: s(51), borderRadius: s(26) },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.secondaryLabel, { fontSize: s(16) }]}>{t('permissions.notNow')}</Text>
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
  },
  title: {
    textAlign: 'center',
    fontFamily: sf.medium,
    color: palette.textMuted,
    fontWeight: '400',
    letterSpacing: -0.4,
  },
  subtitle: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  rowTitle: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  rowBody: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  primary: {
    backgroundColor: palette.logo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  secondary: {
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.textSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryLabel: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
});
