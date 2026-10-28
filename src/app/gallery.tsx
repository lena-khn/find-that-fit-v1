import { Image } from '@/components/sharp-image';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { goBack, returnTo } from '@/lib/navigation';
import {
  listDevicePhotos,
  adoptSearchPhoto,
  openAdjustPhoto,
  peekLibraryPhotos,
  pickDevicePhoto,
  type LibraryPhoto,
} from '@/lib/search-photo';

const TILE = '#ADADAD';

export default function GalleryScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const gap = s(11);
  const pad = s(21);
  const tile = (column - pad * 2 - gap * 2) / 3;
  const cached = peekLibraryPhotos();
  const [photos, setPhotos] = useState<LibraryPhoto[]>(cached);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [ready, setReady] = useState(cached.length > 0);
  const selected = photos.find((photo) => photo.id === selectedId) ?? null;

  const load = async () => {
    const result = await listDevicePhotos();
    setPhotos(result.photos);
    setDenied(result.denied);
    setCanAskAgain(result.canAskAgain);
    setReady(true);
    return result;
  };

  useEffect(() => {
    if (cached.length > 0) return;
    void load();
  }, [cached.length]);

  const allowPhotos = () => {
    if (!canAskAgain) {
      void Linking.openSettings();
      return;
    }
    void load();
  };

  const chooseFromPicker = async () => {
    const picked = await pickDevicePhoto();
    if (!picked) return;
    await adoptSearchPhoto(picked.uri, picked.base64);
    openAdjustPhoto();
  };

  const continueWithPhoto = () => {
    if (!selected) {
      void chooseFromPicker();
      return;
    }
    void adoptSearchPhoto(selected.uri).then(() => openAdjustPhoto());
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

        <ScrollView
          style={styles.photos}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: s(28),
            paddingHorizontal: pad,
            paddingBottom: s(16),
            flexGrow: photos.length === 0 ? 1 : undefined,
          }}>
          {photos.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
              {photos.map((photo) => {
                const chosen = photo.id === selectedId;
                return (
                  <Pressable
                    key={photo.id}
                    accessibilityRole="button"
                    accessibilityLabel={t('scan.photo')}
                    accessibilityState={{ selected: chosen }}
                    onPress={() => setSelectedId(photo.id)}
                    style={{
                      width: tile,
                      height: tile * 1.1,
                      borderRadius: s(18),
                      overflow: 'hidden',
                      backgroundColor: TILE,
                    }}>
                    <Image source={{ uri: photo.uri }} contentFit="cover" style={StyleSheet.absoluteFill} />
                    <View
                      style={{
                        position: 'absolute',
                        top: s(8),
                        right: s(8),
                        width: s(22),
                        height: s(22),
                        borderRadius: s(11),
                        borderWidth: chosen ? 0 : 1.5,
                        borderColor: palette.white,
                        backgroundColor: chosen ? palette.text : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      {chosen ? <Check size={s(12)} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : ready ? (
            <View style={styles.empty}>
              <Text style={[styles.caption, { fontSize: s(15), lineHeight: s(20) }]}>
                {denied ? t('permissions.photosBody') : t('scan.select')}
              </Text>
              {denied ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={allowPhotos}
                  style={({ pressed }) => [
                    styles.primary,
                    { marginTop: s(18), height: s(52), borderRadius: s(26), paddingHorizontal: s(24) },
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.primaryLabel, { fontSize: s(16) }]}>{t('permissions.allow')}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        <View
          style={{
            paddingTop: s(16),
            paddingHorizontal: s(40),
            paddingBottom: pinnedBottom(scale, insets.bottom),
            backgroundColor: palette.background,
          }}>
          <Pressable
            accessibilityRole="button"
            onPress={continueWithPhoto}
            style={({ pressed }) => [styles.primary, { height: s(52), borderRadius: s(26) }, pressed && styles.pressed]}>
            <Text style={[styles.primaryLabel, { fontSize: s(16) }]}>
              {selected ? t('scan.continue') : t('scan.select')}
            </Text>
          </Pressable>
          <Text style={[styles.caption, { fontSize: s(12), lineHeight: s(16), marginTop: s(10) }]}>{t('scan.only')}</Text>
        </View>
      </View>
    </View>
  );
}

function Check({ size }: { size: number }) {
  return (
    <View
      style={{
        width: size * 0.55,
        height: size * 0.34,
        borderLeftWidth: 1.5,
        borderBottomWidth: 1.5,
        borderColor: palette.white,
        transform: [{ rotate: '-45deg' }, { translateY: -size * 0.08 }],
      }}
    />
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
  photos: {
    flex: 1,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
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
