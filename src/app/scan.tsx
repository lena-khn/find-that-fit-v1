import { Image } from '@/components/sharp-image';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { stableItems, type FashionItem } from '@/lib/fashion-track';
import { androidPillText } from '@/lib/pill-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';
import { detectFashionPhoto, photoApiConfigured } from '@/lib/photo-api';
import { logPhotoStage } from '@/lib/photo-edit';
import { adoptSearchPhoto, openAdjustPhoto, pickDevicePhoto } from '@/lib/search-photo';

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
  const [pills, setPills] = useState<FashionItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [still, setStill] = useState<string | null>(null);
  const held = useRef<{ uri: string; base64: string | null } | null>(null);
  const frames = useRef<FashionItem[][]>([]);
  const sampling = useRef(false);
  const asked = useRef(false);
  const captureLock = useRef(false);
  const [pictureSize, setPictureSize] = useState<string | undefined>(undefined);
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

  useEffect(() => {
    if (!granted || !ready || still || !photoApiConfigured()) return;
    let stopped = false;
    const timer = setInterval(() => {
      void sampleFrame();
    }, 1200);
    const sampleFrame = async () => {
      if (stopped || sampling.current || taking || captureLock.current || !camera.current) return;
      sampling.current = true;
      let uri = '';
      try {
        const picture = await camera.current.takePictureAsync({ quality: 0.4 });
        uri = picture?.uri ?? '';
        if (!uri || stopped) return;
        const detected = await detectFashionPhoto(uri);
        if (stopped) return;
        frames.current = [...frames.current, detected.items].slice(-5);
        const stable = stableItems(frames.current);
        setPills(stable);
        if (stable.length > 0) setNotice(null);
      } catch {
        // A failed live frame never becomes a pill and is not stored.
      } finally {
        if (uri) discardFrame(uri);
        sampling.current = false;
      }
    };
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [granted, ready, still, taking]);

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
    setStill(null);
    setPills([]);
    frames.current = [];
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  const openHeldPhoto = () => {
    held.current = null;
    setStill(null);
    setPills([]);
    frames.current = [];
    openAdjustPhoto();
  };

  const reviewPhoto = async (uri: string, base64: string | null) => {
    const saved = await adoptSearchPhoto(uri, base64);
    if (!saved) {
      setNotice(t('scan.captureFailed'));
      return;
    }
    if (uri.startsWith('file') && uri !== saved) discardFrame(uri);
    if (!photoApiConfigured()) {
      openHeldPhoto();
      return;
    }
    try {
      const detected = await detectFashionPhoto(saved);
      if (detected.items.length > 0) {
        held.current = { uri: saved, base64: null };
        frames.current = [];
        setNotice(null);
        setPills(detected.items);
        setStill(saved);
        return;
      }
    } catch {
      logPhotoStage('capture-detect', { status: 'unavailable', uri: saved });
    }
    setPills([]);
    openHeldPhoto();
  };

  const chooseFromLibrary = () => {
    void (async () => {
      const picked = await pickDevicePhoto();
      if (!picked) return;
      await reviewPhoto(picked.uri, picked.base64);
    })();
  };

  const capture = async () => {
    if (still) {
      openHeldPhoto();
      return;
    }
    if (!camera.current || !ready || taking) return;
    captureLock.current = true;
    setTaking(true);
    setNotice(t('scan.preparing'));
    try {
      const started = Date.now();
      while (sampling.current && Date.now() - started < 800) {
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      if (Platform.OS === 'web') await raiseWebCameraResolution();
      const picture = await camera.current.takePictureAsync({
        quality: 1,
        base64: false,
        exif: true,
        skipProcessing: false,
        imageType: 'jpg',
        isImageMirror: false,
      });
      const exif = picture?.exif as { Orientation?: number } | undefined;
      logPhotoStage('capture', {
        width: picture?.width ?? 0,
        height: picture?.height ?? 0,
        orientation: exif?.Orientation ?? 'processed',
        rotation_deg: 0,
        flip_h: false,
        enhance: false,
        facing,
        pictureSize: pictureSize ?? 'preview',
      });
      if (!picture?.uri && !picture?.base64) {
        setNotice(t('scan.captureFailed'));
        return;
      }
      await reviewPhoto(picture?.uri ?? '', picture?.base64 ?? null);
    } catch {
      setNotice(t('scan.captureFailed'));
    } finally {
      captureLock.current = false;
      setTaking(false);
    }
  };

  const onCameraReady = () => {
    setReady(true);
    void (async () => {
      try {
        const sizes = await camera.current?.getAvailablePictureSizesAsync();
        const best = largestPictureSize(sizes);
        logPhotoStage('camera-ready', { pictureSizes: sizes ?? [], selected: best ?? 'default', facing });
        if (best && best !== pictureSize) setPictureSize(best);
        if (Platform.OS === 'web') await raiseWebCameraResolution();
      } catch {
        logPhotoStage('camera-ready', { pictureSizes: [], selected: 'default', facing });
      }
    })();
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1, backgroundColor: PREVIEW }}>
        {granted ? (
          <CameraView
            ref={camera}
            facing={facing}
            mirror={false}
            mode="picture"
            pictureSize={pictureSize}
            style={StyleSheet.absoluteFill}
            onCameraReady={onCameraReady}
          />
        ) : null}
        {still ? <Image source={{ uri: still }} contentFit="cover" style={StyleSheet.absoluteFill} /> : null}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {pills.map((item) => (
            <View
              key={item.id}
              style={{ position: 'absolute', top: `${item.box.y * 100}%`, left: `${item.box.x * 100}%` }}>
              <View style={[styles.pill, { height: s(28), borderRadius: s(14), paddingHorizontal: s(12), borderWidth: 0.5 }]}>
                <View style={{ width: s(7), height: s(7), borderRadius: s(4), backgroundColor: GOLD, marginRight: s(6) }} />
                <Text style={[styles.pillLabel, { fontSize: s(13) }, Platform.OS === 'android' ? androidPillText : { lineHeight: s(16) }]}>
                  {t(`fashion.${item.category}` as 'fashion.skirt')}
                </Text>
              </View>
            </View>
          ))}
        </View>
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
              {pills.length === 0 ? (
                <View pointerEvents="none" style={[styles.hintWrap, { bottom: Math.min(s(78), Math.max(s(12), frameH * 0.12)), paddingHorizontal: s(18) }]}>
                  <Text style={[styles.hint, { fontSize: s(13), lineHeight: s(18) }]}>{notice ?? t('scan.pointHint')}</Text>
                </View>
              ) : null}
            </View>
          ) : (
            <View style={{ width: frameW, alignItems: 'center', paddingHorizontal: s(24) }}>
              <Text style={[styles.permissionBody, { fontSize: s(15), lineHeight: s(20) }]}>
                {permission ? t('scan.cameraOff') : t('permissions.cameraBody')}
              </Text>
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
            <Text style={[styles.actionLabel, { fontSize: s(16) }]}>{still ? t('scan.continue') : t('scan.click')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function largestPictureSize(sizes: string[] | undefined) {
  if (!sizes?.length) return undefined;
  let best = sizes[0];
  let area = 0;
  for (const size of sizes) {
    const match = /(\d+)\s*[x×]\s*(\d+)/i.exec(size);
    const pixels = match ? Number(match[1]) * Number(match[2]) : 0;
    if (pixels >= area) {
      area = pixels;
      best = size;
    }
  }
  return best;
}

async function raiseWebCameraResolution() {
  if (typeof document === 'undefined') return;
  const video = document.querySelector('video');
  const stream = video && 'srcObject' in video ? (video.srcObject as MediaStream | null) : null;
  const track = stream?.getVideoTracks?.()[0];
  if (!track || typeof track.applyConstraints !== 'function') return;
  const caps = typeof track.getCapabilities === 'function' ? track.getCapabilities() : undefined;
  const maxWidth = Math.min(2048, caps?.width?.max ?? 1920);
  const maxHeight = Math.min(2048, caps?.height?.max ?? 1080);
  try {
    await track.applyConstraints({
      width: { ideal: maxWidth },
      height: { ideal: maxHeight },
    });
    const settings = track.getSettings();
    logPhotoStage('web-camera', { width: settings.width ?? 0, height: settings.height ?? 0, orientation: 'video-track' });
  } catch {
    logPhotoStage('web-camera', { width: 0, height: 0, orientation: 'constraint-rejected' });
  }
}

function discardFrame(uri: string) {
  if (!uri.startsWith('file')) return;
  try {
    const file = new File(uri) as File & { exists?: boolean; delete?: () => void };
    if (file.exists !== false) file.delete?.();
  } catch {
    // Live frames are dropped even when the cache file is already gone.
  }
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
  hintWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  hint: {
    textAlign: 'center',
    fontFamily: sf.medium,
    color: 'rgba(255,255,255,0.82)',
    fontWeight: '400',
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
