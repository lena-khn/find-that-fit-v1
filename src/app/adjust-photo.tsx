import { Image } from '@/components/sharp-image';
import { useTranslation } from 'react-i18next';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { clothingFound } from '@/lib/detection';
import { getSearchPhoto, resolveSearchPhoto, setSearchPhoto, useSearchPhoto } from '@/lib/search-photo';
import { pinnedBottom } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';
import { getProfile } from '@/lib/profile';
import { requestSearchLimit } from '@/lib/search-limit';
import { takeSearch } from '@/lib/search-quota';
import {
  RATIO_VALUE,
  cropInImage,
  cropPhoto,
  defaultCrop,
  enhancePhoto,
  hitTestCrop,
  prepareWorkingPhoto,
  resizeCrop,
  rotatePhotoQuarter,
  type CropRect,
  type RatioId,
} from '@/lib/adjust-photo';

const androidCenter =
  Platform.OS === 'android'
    ? { includeFontPadding: false as const, textAlign: 'center' as const, textAlignVertical: 'center' as const }
    : null;

const PREVIEW = '#ADADAD';
const CARD = '#2A2A2A';
const RATIOS: RatioId[] = ['free', '4:5', '1:1', '9:16'];
const RATIO_LABEL: Record<RatioId, string> = { free: 'Free', '4:5': '4:5', '1:1': '1:1', '9:16': '9:16' };

const toolGradient = Platform.select({
  web: {
    backgroundImage: 'linear-gradient(90deg, rgba(18,18,18,0.11) 0%, rgba(120,120,120,0.11) 100%)',
  },
  default: {
    experimental_backgroundImage: 'linear-gradient(90deg, rgba(18,18,18,0.11) 0%, rgba(120,120,120,0.11) 100%)',
  },
}) as ViewStyle;

export default function AdjustPhotoScreen() {
  const { t } = useTranslation();
  const { photo, found, at } = useLocalSearchParams<{ photo?: string; found?: string; at?: string }>();
  const storedPhoto = useSearchPhoto();
  const initialUri = resolveSearchPhoto(photo);
  const { frameWidth: column, scale, height, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  const sourceImage = storedPhoto || getSearchPhoto() || initialUri;
  const [workingImage, setWorkingImage] = useState<string | null>(sourceImage);
  const workingRef = useRef(workingImage);
  const editedRef = useRef(false);
  const session = useRef(0);
  workingRef.current = workingImage;
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const sizeRef = useRef(imageSize);
  sizeRef.current = imageSize;
  const restoreRef = useRef<{ uri: string; width: number; height: number } | null>(null);
  const [ratio, setRatio] = useState<RatioId>('free');
  const [cropMode] = useState(true);
  const [enhanced, setEnhanced] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, w: 0, h: 0 });

  const cropRef = useRef(crop);
  const ratioRef = useRef(ratio);
  const stageRef = useRef(stage);
  const cropModeRef = useRef(cropMode);
  cropRef.current = crop;
  ratioRef.current = ratio;
  stageRef.current = stage;
  cropModeRef.current = cropMode;

  useEffect(() => {
    if (editedRef.current) return;
    const next = sourceImage;
    if (!next) {
      setReady(true);
      return;
    }
    const ticket = session.current + 1;
    session.current = ticket;
    setReady(false);
    let cancelled = false;
    void (async () => {
      const prepared = await prepareWorkingPhoto(next);
      if (cancelled || ticket !== session.current) return;
      if (!editedRef.current && prepared) {
        workingRef.current = prepared.uri;
        setWorkingImage(prepared.uri);
        sizeRef.current = { width: prepared.width, height: prepared.height };
        setImageSize(sizeRef.current);
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [at, photo, sourceImage]);

  const android = Platform.OS === 'android';
  const headerH = Math.max(s(46), insets.top + s(12)) + s(28);
  const chipH = s(android ? 32 : 25);
  const toolSize = s(android ? 64 : 54);
  const bottomGap = android ? s(20) : pinnedBottom(scale, insets.bottom);
  const belowPhoto = s(45 + 26 + 21 + 27 + 51) + chipH + toolSize + bottomGap;
  const availablePhoto = height - headerH - belowPhoto;
  const photoH = android ? Math.max(s(140), availablePhoto) : Math.min(s(535), Math.max(s(140), availablePhoto));

  const measured = useRef(false);
  const onStageLayout = (w: number, h: number) => {
    setStage({ w, h });
    stageRef.current = { w, h };
    if (!measured.current && w > 0 && h > 0) {
      measured.current = true;
      const frame = defaultCrop(w, h, RATIO_VALUE[ratioRef.current]);
      cropRef.current = frame;
      setCrop(frame);
    }
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => cropModeRef.current,
        onMoveShouldSetPanResponder: () => cropModeRef.current,
        onPanResponderGrant: (event) => {
          const handle = hitTestCrop(cropRef.current, event.nativeEvent.locationX, event.nativeEvent.locationY, 28);
          if (!handle) return;
          drag.current = { handle, start: { ...cropRef.current } };
        },
        onPanResponderMove: (_, gesture) => {
          if (!drag.current) return;
          const next = resizeCrop(
            drag.current.start,
            gesture.dx,
            gesture.dy,
            drag.current.handle,
            RATIO_VALUE[ratioRef.current],
            stageRef.current.w,
            stageRef.current.h,
          );
          cropRef.current = next;
          setCrop(next);
        },
        onPanResponderRelease: () => {
          drag.current = null;
        },
      }),
    [],
  );
  const drag = useRef<{ handle: NonNullable<ReturnType<typeof hitTestCrop>>; start: CropRect } | null>(null);

  const chooseRatio = (next: RatioId) => {
    if (busy) return;
    setRatio(next);
    ratioRef.current = next;
    if (stage.w > 0) {
      const frame = defaultCrop(stage.w, stage.h, RATIO_VALUE[next]);
      cropRef.current = frame;
      setCrop(frame);
    }
  };

  const showPhoto = (next: { uri: string; width: number; height: number }, frame: 'fit' | 'ratio' | 'keep') => {
    session.current += 1;
    editedRef.current = true;
    workingRef.current = next.uri;
    setWorkingImage(next.uri);
    sizeRef.current = { width: next.width, height: next.height };
    setImageSize(sizeRef.current);
    if (frame === 'keep' || stageRef.current.w <= 0) return;
    const nextFrame =
      frame === 'fit'
        ? fittedFrame(stageRef.current.w, stageRef.current.h, next.width, next.height)
        : defaultCrop(stageRef.current.w, stageRef.current.h, RATIO_VALUE[ratioRef.current]);
    cropRef.current = nextFrame;
    setCrop(nextFrame);
  };

  const pendingCrop = () => {
    const size = sizeRef.current;
    const frame = cropRef.current;
    const stageSize = stageRef.current;
    const current = workingRef.current;
    if (!current || !size || stageSize.w <= 0 || frame.w <= 1 || frame.h <= 1) return null;
    const rect = cropInImage(frame, stageSize.w, stageSize.h, size.width, size.height);
    const coversWidth = rect.originX <= 2 && rect.width >= size.width - 4;
    const coversHeight = rect.originY <= 2 && rect.height >= size.height - 4;
    if (coversWidth && coversHeight) return null;
    return { uri: current, rect };
  };

  const rotate = async () => {
    const current = workingRef.current;
    if (busy || !ready || !current) return;
    setBusy(true);
    restoreRef.current = null;
    setEnhanced(false);
    try {
      const rotated = await rotatePhotoQuarter(current);
      if (rotated) showPhoto(rotated, 'ratio');
    } finally {
      setBusy(false);
    }
  };

  const applyCrop = async () => {
    const pending = pendingCrop();
    if (busy || !ready || !pending) return;
    setBusy(true);
    restoreRef.current = null;
    setEnhanced(false);
    try {
      const cropped = await cropPhoto(pending.uri, pending.rect);
      if (cropped) showPhoto(cropped, 'fit');
    } finally {
      setBusy(false);
    }
  };

  const toggleEnhance = async () => {
    const current = workingRef.current;
    const size = sizeRef.current;
    if (busy || !ready || !current || !size) return;
    if (enhanced && restoreRef.current) {
      const previous = restoreRef.current;
      restoreRef.current = null;
      setEnhanced(false);
      showPhoto(previous, 'keep');
      return;
    }
    setBusy(true);
    try {
      const boosted = await enhancePhoto(current);
      if (!boosted) return;
      restoreRef.current = { uri: current, width: size.width, height: size.height };
      setEnhanced(true);
      showPhoto(boosted, 'keep');
    } finally {
      setBusy(false);
    }
  };

  const findItems = async () => {
    const fallback = workingRef.current;
    if (busy || !ready || !fallback) return;
    if (!takeSearch(getProfile().plan)) {
      requestSearchLimit();
      router.replace('/home');
      return;
    }
    const detected = clothingFound(typeof found === 'string' ? found : undefined, cropRef.current, stageRef.current) ? '1' : '0';
    setBusy(true);
    try {
      let output = fallback;
      const pending = pendingCrop();
      if (pending) {
        const cropped = await cropPhoto(pending.uri, pending.rect);
        if (cropped) output = cropped.uri;
      }
      setSearchPhoto(output);
      router.push({ pathname: '/analyzing', params: { found: detected } });
    } catch {
      setSearchPhoto(fallback);
      router.push({ pathname: '/analyzing', params: { found: detected } });
    } finally {
      setBusy(false);
    }
  };

  const back = () => {
    goBack('/scan');
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <View
          style={{
            paddingTop: Math.max(s(46), insets.top + s(12)),
            paddingHorizontal: s(20),
            height: Math.max(s(46), insets.top + s(12)) + s(28),
            flexDirection: 'row',
            alignItems: 'center',
          }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} hitSlop={12} onPress={back} style={styles.backHit}>
            <Image source={require('@/assets/images/adjust/back.png')} contentFit="contain" style={{ width: s(24), height: s(24) }} />
          </Pressable>
          <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{t('scan.adjust')}</Text>
          <View style={styles.backHit} />
        </View>

        <View style={{ alignItems: 'center', marginTop: s(45) }}>
          <View
            onLayout={(event) => onStageLayout(event.nativeEvent.layout.width, event.nativeEvent.layout.height)}
            {...(cropMode && !busy ? responder.panHandlers : {})}
            style={{
              width: s(android ? 340 : 320),
              height: photoH,
              borderRadius: s(42),
              overflow: 'hidden',
              backgroundColor: PREVIEW,
            }}>
            <View style={StyleSheet.absoluteFill}>
              {workingImage ? (
                <Image
                  key={workingImage}
                  recyclingKey={workingImage}
                  cachePolicy="none"
                  source={{ uri: workingImage }}
                  contentFit="contain"
                  style={StyleSheet.absoluteFill}
                />
              ) : (
                <View style={[styles.fill, styles.placeholder]}>
                  <View style={[styles.mark, { width: '48%', height: s(8), marginBottom: s(12) }]} />
                  <View style={[styles.mark, { width: '72%', height: s(8), marginBottom: s(12), opacity: 0.7 }]} />
                  <View style={[styles.mark, { width: '58%', height: s(8), opacity: 0.5 }]} />
                </View>
              )}
            </View>
            {busy || !ready ? (
              <View pointerEvents="none" style={styles.loading}>
                <ActivityIndicator color={palette.text} />
              </View>
            ) : null}
            {cropMode && crop.w > 0 ? <CropOverlay crop={crop} scale={scale} /> : null}
          </View>
        </View>

        <View style={[styles.chipRow, { marginTop: s(26), marginBottom: s(21), gap: s(9) }]}>
          {RATIOS.map((item) => {
            const selected = item === ratio;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                disabled={busy || !ready}
                onPress={() => chooseRatio(item)}
                style={{
                  width: s(android ? 66 : 54),
                  height: chipH,
                  borderRadius: s(android ? 16 : 13),
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: selected ? CARD : palette.white,
                  borderWidth: selected ? 0 : 0.5,
                  borderColor: 'rgba(18,18,18,0.5)',
                }}>
                <Text
                  style={[
                    styles.chipLabel,
                    androidCenter,
                    { fontSize: s(12), color: selected ? palette.white : palette.text },
                  ]}>
                  {item === 'free' ? t('common.free') : RATIO_LABEL[item]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.toolRow, { gap: s(10), marginBottom: s(27) }]}>
          <ToolButton
            label={t('scan.crop')}
            icon={require('@/assets/images/adjust/crop.png')}
            selected={cropMode}
            disabled={busy || !ready}
            scale={scale}
            onPress={() => void applyCrop()}
          />
          <ToolButton
            label={t('scan.rotate')}
            icon={require('@/assets/images/adjust/rotate.png')}
            selected={false}
            disabled={busy || !ready}
            scale={scale}
            onPress={() => void rotate()}
          />
          <ToolButton
            label={t('scan.enhance')}
            icon={require('@/assets/images/adjust/enhance.png')}
            selected={enhanced}
            disabled={busy || !ready}
            scale={scale}
            onPress={() => void toggleEnhance()}
          />
        </View>

        <View style={{ paddingHorizontal: s(40), paddingBottom: bottomGap }}>
          <Pressable
            accessibilityRole="button"
            disabled={busy || !ready}
            onPress={() => void findItems()}
            style={({ pressed }) => [
              styles.find,
              { height: s(51), borderRadius: s(26) },
              (pressed || busy) && styles.pressed,
            ]}>
            <Text style={[styles.findLabel, { fontSize: s(16) }]}>{t('scan.find')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function fittedFrame(stageW: number, stageH: number, imageW: number, imageH: number): CropRect {
  const scale = Math.min(stageW / imageW, stageH / imageH);
  const w = imageW * scale;
  const h = imageH * scale;
  return { x: (stageW - w) / 2, y: (stageH - h) / 2, w, h };
}

function ToolButton({
  label,
  icon,
  selected,
  disabled,
  scale,
  onPress,
}: {
  label: string;
  icon: number;
  selected: boolean;
  disabled?: boolean;
  scale: number;
  onPress: () => void;
}) {
  const s = (value: number) => value * scale;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.tool,
        selected ? toolGradient : styles.toolIdle,
        {
          width: s(Platform.OS === 'android' ? 64 : 54),
          height: s(Platform.OS === 'android' ? 64 : 54),
          borderRadius: s(Platform.OS === 'android' ? 18 : 16),
          borderWidth: 0.5,
          borderColor: palette.text,
          opacity: disabled ? 0.45 : 1,
        },
      ]}>
      <Image source={icon} contentFit="contain" style={{ width: s(20), height: s(20) }} />
      <Text style={[styles.toolLabel, androidCenter, { fontSize: s(10), marginTop: s(2) }]}>{label}</Text>
    </Pressable>
  );
}

function CropOverlay({ crop, scale }: { crop: CropRect; scale: number }) {
  const s = (value: number) => value * scale;
  const radius = s(22);
  const arm = s(46);
  const stroke = Math.max(2, s(2));
  const corner = {
    position: 'absolute' as const,
    width: arm,
    height: arm,
    borderColor: palette.white,
  };
  return (
    <View pointerEvents="none" style={[styles.crop, { left: crop.x, top: crop.y, width: crop.w, height: crop.h }]}>
      <View style={[corner, { top: 0, left: 0, borderTopWidth: stroke, borderLeftWidth: stroke, borderTopLeftRadius: radius }]} />
      <View style={[corner, { top: 0, right: 0, borderTopWidth: stroke, borderRightWidth: stroke, borderTopRightRadius: radius }]} />
      <View style={[corner, { bottom: 0, left: 0, borderBottomWidth: stroke, borderLeftWidth: stroke, borderBottomLeftRadius: radius }]} />
      <View style={[corner, { bottom: 0, right: 0, borderBottomWidth: stroke, borderRightWidth: stroke, borderBottomRightRadius: radius }]} />
      {[1 / 3, 2 / 3].map((part) => (
        <View
          key={`v-${part}`}
          style={{
            position: 'absolute',
            left: crop.w * part,
            top: 0,
            bottom: 0,
            width: 1,
            backgroundColor: 'rgba(255,255,255,0.45)',
          }}
        />
      ))}
      {[1, 2, 3, 4, 5, 6, 7].map((part) => (
        <View
          key={`h-${part}`}
          style={{
            position: 'absolute',
            top: crop.h * (part / 8),
            left: 0,
            right: 0,
            height: 1,
            backgroundColor: 'rgba(255,255,255,0.28)',
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  backHit: {
    width: 36,
    height: 28,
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
  fill: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crop: {
    position: 'absolute',
  },
  chipRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  chipLabel: {
    fontFamily: sf.medium,
    fontWeight: '400',
  },
  toolRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  tool: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolIdle: {
    backgroundColor: palette.white,
  },
  toolLabel: {
    fontFamily: sf.medium,
    color: palette.text,
    fontWeight: '400',
  },
  find: {
    backgroundColor: palette.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  findLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
});
