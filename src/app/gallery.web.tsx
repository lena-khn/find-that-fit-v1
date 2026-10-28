import { Image } from '@/components/sharp-image';
import * as ImagePicker from 'expo-image-picker';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack, returnTo } from '@/lib/navigation';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { adoptSearchPhoto, openAdjustPhoto } from '@/lib/search-photo';

export default function GalleryScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  const pick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: true });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset?.uri && !asset?.base64) return;
    await adoptSearchPhoto(asset?.uri ?? '', asset?.base64);
    openAdjustPhoto();
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <View
          style={{
            paddingTop: Math.max(s(30), insets.top + s(8)),
            paddingBottom: s(CONTENT_GAP),
            paddingHorizontal: s(20),
            flexDirection: 'row',
            alignItems: 'center',
          }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('scan.close')}
            hitSlop={12}
            onPress={() => goBack('/scan')}
            style={[styles.headerSlot, { width: s(36), height: s(36) }]}>
            <Image source={require('@/assets/images/close.png')} contentFit="contain" style={{ width: s(26), height: s(30) }} />
          </Pressable>
          <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{t('scan.gallery')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.scan')}
            onPress={() => returnTo('/scan')}
            style={[styles.cameraButton, styles.headerSlot, { width: s(36), height: s(36), borderRadius: s(18) }]}>
            <Image
              source={require('@/assets/images/home/camera.png')}
              contentFit="contain"
              tintColor={palette.white}
              style={{ width: s(18), height: s(18) }}
            />
          </Pressable>
        </View>
        <View style={{ flex: 1 }} />
        <View
          style={{
            paddingTop: s(16),
            paddingHorizontal: s(40),
            paddingBottom: pinnedBottom(scale, insets.bottom),
          }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void pick();
            }}
            style={({ pressed }) => [styles.primary, { height: s(52), borderRadius: s(26) }, pressed && styles.pressed]}>
            <Text style={[styles.primaryLabel, { fontSize: s(16) }]}>{t('scan.select')}</Text>
          </Pressable>
          <Text style={[styles.caption, { fontSize: s(12), lineHeight: s(16), marginTop: s(10) }]}>{t('scan.only')}</Text>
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
  headerSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  cameraButton: {
    backgroundColor: palette.text,
  },
  primary: {
    backgroundColor: palette.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  caption: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
});
