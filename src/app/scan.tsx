import { Image } from '@/components/sharp-image';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { androidPillText } from '@/lib/pill-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';
import { adoptSearchPhoto, openAdjustPhoto, presentPhotoLibrary } from '@/lib/search-photo';

const PREVIEW = '#1C1C1C';
const GOLD = '#FFBB00';

export default function ScanScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, height, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>('back');
  const [ready, setReady] = useState(false);
  const [taking, setTaking] = useState(false);
  const asked = useRef(false);
  const topChrome = Math.max(s(30), insets.top + s(8)) + s(40);
  const actionBottom = pinnedBottom(scale, insets.bottom);
  const bottomChrome = actionBottom + s(50) + s(20);
  const frameMaxW = Math.max(s(160), column - s(28));
  const frameMaxH = Math.max(s(180), height - topChrome - bottomChrome);
  const frameRatio = 360 / 609;
  let frameW = Math.min(s(360), frameMaxW);
  let frameH = frameW / frameRatio;
  if (frameH > frameMaxH) {
    frameH = frameMaxH;
    frameW = Math.min(frameMaxW, frameH * frameRatio);
  }
  const granted = permission?.granted === true;

  useEffect(() => {
    if (!permission || permission.granted || asked.current) return;
    asked.current = true;
    void requestPermission();
  }, [permission, requestPermission]);

  const close = () => {
    goBack('/home');
  };

  const allowCamera = () => {
    if (permission && !permission.granted && permission.canAskAgain === false) {
      void Linking.openSettings();
      return;
    }
    void requestPermission();
  };

  const switchCamera = () => {
    if (!granted || taking) return;
    setReady(false);
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  const chooseFromLibrary = () => {
    void presentPhotoLibrary();
  };

  const capture = async () => {
    if (!camera.current || !ready || taking) return;
    setTaking(true);
    try {
      const picture = await camera.current.takePictureAsync({ quality: 0.7, base64: true });
      if (!picture?.uri && !picture?.base64) return;
      await adoptSearchPhoto(picture?.uri ?? '', picture?.base64);
      openAdjustPhoto();
    } catch {
      // The preview stays up so the shutter can be tried again.
    } finally {
      setTaking(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1, backgroundColor: PREVIEW }}>
        {granted ? (
          <CameraView
            ref={camera}
            facing={facing}
            mode="picture"
            style={StyleSheet.absoluteFill}
            onCameraReady={() => setReady(true)}
          />
        ) : null}
        <View
          style={{
            position: 'absolute',
            top: Math.max(s(30), insets.top + s(8)),
            left: s(24),
            right: s(24),
            zIndex: 2,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('scan.close')} hitSlop={12} onPress={close}>
            <Image
              source={require('@/assets/images/close.png')}
              contentFit="contain"
              style={{ width: s(26), height: s(30) }}
            />
          </Pressable>
          {granted ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('scan.switch')} hitSlop={12} onPress={switchCamera}>
              <Image
                source={require('@/assets/images/scan/switch-camera.png')}
                contentFit="contain"
                style={{ width: s(22), height: s(22) }}
              />
            </Pressable>
          ) : (
            <View style={{ width: s(22), height: s(22) }} />
          )}
        </View>

        <View pointerEvents="box-none" style={[styles.preview, { top: topChrome, bottom: bottomChrome }]}>
          {granted ? (
            <View style={{ width: frameW, height: frameH }}>
              <Brackets scale={scale} frameW={frameW} frameH={frameH} />
              <View pointerEvents="none" style={[styles.pillWrap, { bottom: Math.min(s(78), Math.max(s(12), frameH * 0.12)) }]}>
                <View
                  style={[
                    styles.pill,
                    { height: s(28), borderRadius: s(14), paddingHorizontal: s(12), borderWidth: 0.5 },
                  ]}>
                  <View
                    style={{
                      width: s(7),
                      height: s(7),
                      borderRadius: s(4),
                      backgroundColor: GOLD,
                      marginRight: s(6),
                    }}
                  />
                  <Text style={[styles.pillLabel, { fontSize: s(13) }, Platform.OS === 'android' ? androidPillText : { lineHeight: s(16) }]}>
                    {t('scan.detected')}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={{ width: frameW, alignItems: 'center', paddingHorizontal: s(24) }}>
              <Text style={[styles.permissionBody, { fontSize: s(15), lineHeight: s(20) }]}>{t('permissions.cameraBody')}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={allowCamera}
                style={({ pressed }) => [
                  styles.action,
                  { marginTop: s(18), height: s(50), borderRadius: s(25), paddingHorizontal: s(22) },
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.actionLabel, { fontSize: s(16) }]}>{t('permissions.allow')}</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View
          style={{
            position: 'absolute',
            left: s(20),
            right: s(20),
            bottom: actionBottom,
            zIndex: 2,
            flexDirection: 'row',
            gap: s(12),
          }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void chooseFromLibrary();
            }}
            style={({ pressed }) => [
              styles.action,
              { height: s(50), borderRadius: s(25), flex: 1.2, gap: s(8) },
              pressed && styles.pressed,
            ]}>
            <Image
              source={require('@/assets/images/home/upload.png')}
              contentFit="contain"
              tintColor={palette.white}
              style={{ width: s(Platform.OS === 'android' ? 22 : 18), height: s(Platform.OS === 'android' ? 22 : 18) }}
            />
            <Text style={[styles.actionLabel, { fontSize: s(16) }]}>{t('scan.upload')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !granted || !ready || taking }}
            onPress={() => {
              void capture();
            }}
            style={({ pressed }) => [
              styles.action,
              { height: s(50), borderRadius: s(25), flex: 1, opacity: granted && ready && !taking ? 1 : 0.55 },
              pressed && granted && ready && !taking && styles.pressed,
            ]}>
            <View
              style={{
                position: 'absolute',
                left: s(6),
                width: s(36),
                height: s(36),
                borderRadius: s(18),
                backgroundColor: palette.white,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Image
                source={require('@/assets/images/home/camera.png')}
                contentFit="contain"
                tintColor={palette.text}
                style={{ width: s(Platform.OS === 'android' ? 20 : 16), height: s(Platform.OS === 'android' ? 20 : 16) }}
              />
            </View>
            <Text style={[styles.actionLabel, { fontSize: s(16) }]}>{t('scan.click')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Brackets({ scale, frameW, frameH }: { scale: number; frameW: number; frameH: number }) {
  const s = (value: number) => value * scale;
  const size = Math.min(s(54), frameW * 0.22, frameH * 0.16);
  const radius = s(30);
  const thick = Math.max(2, s(2.5));
  const corner = {
    position: 'absolute' as const,
    width: size,
    height: size,
    borderColor: palette.white,
    backgroundColor: 'transparent',
  };

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[corner, { top: 0, left: 0, borderTopWidth: thick, borderLeftWidth: thick, borderTopLeftRadius: radius }]} />
      <View style={[corner, { top: 0, right: 0, borderTopWidth: thick, borderRightWidth: thick, borderTopRightRadius: radius }]} />
      <View style={[corner, { bottom: 0, left: 0, borderBottomWidth: thick, borderLeftWidth: thick, borderBottomLeftRadius: radius }]} />
      <View style={[corner, { bottom: 0, right: 0, borderBottomWidth: thick, borderRightWidth: thick, borderBottomRightRadius: radius }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: PREVIEW,
    alignItems: 'center',
  },
  preview: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderColor: palette.textSubtle,
  },
  pillLabel: {
    fontFamily: sf.medium,
    color: palette.white,
    fontWeight: '400',
  },
  permissionBody: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: palette.white,
    fontWeight: '400',
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.text,
  },
  actionLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
});
