import { Image } from '@/components/sharp-image';
import { useTranslation } from 'react-i18next';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image as RNImage, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { getSearchPhoto, resolveSearchPhoto, setSearchPhoto, useSearchPhoto } from '@/lib/search-photo';
import { setPendingAnalysis } from '@/lib/pending-analysis';
import { pinnedBottom } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';
import { getProfile } from '@/lib/profile';
import { requestSearchLimit } from '@/lib/search-limit';
import { clearPipeline } from '@/lib/pipeline-session';
import { assertSearchAllowed } from '@/lib/pipeline-service';
import { RATIO_VALUE, enhancePhoto, hitTestCrop, prepareWorkingPhoto, readDisplayQuarter, renderEditLocal, resizeCrop, type CropRect, type RatioId } from '@/lib/adjust-photo';
import { photoApiConfigured, renderPhoto, uploadOriginal } from '@/lib/photo-api';
import { nextActiveTool, type ActiveTool } from '@/lib/adjust-tools';
import { cropFrame, letterbox, logPhotoStage, normalizedCrop, rotationDegrees, visibleSize, type PhotoEdit } from '@/lib/photo-edit';

const androidCenter =
  Platform.OS === 'android'
    ? { includeFontPadding: false as const, textAlign: 'center' as const, textAlignVertical: 'center' as const }
    : null;

const PREVIEW = '#ADADAD';
const CARD = '#2A2A2A';
const RATIOS: RatioId[] = ['free', '4:5', '1:1', '9:16'];
const RATIO_LABEL: Record<RatioId, string> = { free: 'Free', '4:5': '4:5', '1:1': '1:1', '9:16': '9:16' };

export default function AdjustPhotoScreen() {
  const { t } = useTranslation();
  const { photo, at } = useLocalSearchParams<{ photo?: string; at?: string }>();
  const storedPhoto = useSearchPhoto();
  const initialUri = resolveSearchPhoto(photo);
  const { frameWidth: column, scale, height, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  const sourceImage = storedPhoto || getSearchPhoto() || initialUri;
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const sizeRef = useRef(imageSize);
  sizeRef.current = imageSize;
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [ratio, setRatio] = useState<RatioId>('free');
  const [activeTool, setActiveTool] = useState<ActiveTool>('crop');
  const [quarter, setQuarter] = useState(0);
  const [straight, setStraight] = useState(0);
  const [enhanced, setEnhanced] = useState(false);
  const [enhanceUri, setEnhanceUri] = useState<string | null>(null);
  const [comparing, setComparing] = useState(false);
  const [enhanceNotice, setEnhanceNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, w: 0, h: 0 });
  const [trackWidth, setTrackWidth] = useState(1);

  const cropRef = useRef(crop);
  const ratioRef = useRef(ratio);
  const stageRef = useRef(stage);
  const activeToolRef = useRef(activeTool);
  const bakedUri = useRef<string | null>(null);
  const quarterRef = useRef(quarter);
  const straightRef = useRef(straight);
  const enhancedRef = useRef(enhanced);
  const photoIdRef = useRef(photoId);
  const trackRef = useRef(trackWidth);
  const enhanceTicket = useRef(0);
  const enhanceHold = useRef(false);
  const enhanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  cropRef.current = crop;
  ratioRef.current = ratio;
  stageRef.current = stage;
  activeToolRef.current = activeTool;
  quarterRef.current = quarter;
  straightRef.current = straight;
  enhancedRef.current = enhanced;
  photoIdRef.current = photoId;
  trackRef.current = trackWidth;
  const measured = useRef(false);

  useEffect(() => {
    const next = sourceImage;
    setQuarter(0);
    setStraight(0);
    setEnhanced(false);
    setEnhanceUri(null);
    setComparing(false);
    setEnhanceNotice(false);
    setFailed(false);
    setActiveTool('crop');
    activeToolRef.current = 'crop';
    setCrop({ x: 0, y: 0, w: 0, h: 0 });
    cropRef.current = { x: 0, y: 0, w: 0, h: 0 };
    measured.current = false;
    setPhotoId(null);
    quarterRef.current = 0;
    straightRef.current = 0;
    enhancedRef.current = false;
    photoIdRef.current = null;
    if (!next) {
      setReady(true);
      return;
    }
    setReady(false);
    let cancelled = false;
    RNImage.getSize(
      next,
      (width, height) => {
        if (cancelled || width <= 0 || height <= 0) return;
        if (bakedUri.current && bakedUri.current !== next) return;
        sizeRef.current = { width, height };
        setImageSize(sizeRef.current);
      },
      () => undefined,
    );
    const giveUp = setTimeout(() => {
      if (!cancelled) setReady(true);
    }, 12000);
    if (!photoApiConfigured()) {
      setReady(true);
      return () => {
        cancelled = true;
        clearTimeout(giveUp);
      };
    }
    void (async () => {
      try {
        const saved = await uploadOriginal(next);
        if (cancelled) return;
        photoIdRef.current = saved.photo_id;
        setPhotoId(saved.photo_id);
        if (saved.width > 0 && saved.height > 0) {
          sizeRef.current = { width: saved.width, height: saved.height };
          setImageSize(sizeRef.current);
          logPhotoStage('uploaded', { width: saved.width, height: saved.height, orientation: 1, photo_id: saved.photo_id });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.warn('[photo] upload skipped', message);
        logPhotoStage('upload', { status: 'unavailable', message });
      } finally {
        if (!cancelled) setReady(true);
        clearTimeout(giveUp);
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(giveUp);
    };
  }, [at, photo, sourceImage]);

  useEffect(() => {
    if (!sourceImage || bakedUri.current === sourceImage) return;
    let cancelled = false;
    void prepareWorkingPhoto(sourceImage).then(async (prepared) => {
      if (cancelled) return;
      if (!prepared) {
        bakedUri.current = sourceImage;
        const quarterTurn = await readDisplayQuarter(sourceImage);
        if (cancelled || quarterRef.current !== 0) return;
        if (quarterTurn) {
          quarterRef.current = quarterTurn;
          setQuarter(quarterTurn);
          logPhotoStage('preview-exif', { orientation: quarterTurn * 90 });
        }
        return;
      }
      bakedUri.current = prepared.uri;
      sizeRef.current = { width: prepared.width, height: prepared.height };
      setImageSize({ width: prepared.width, height: prepared.height });
      setFailed(false);
      if (prepared.uri !== sourceImage) setSearchPhoto(prepared.uri);
    });
    return () => {
      cancelled = true;
    };
  }, [sourceImage]);

  const android = Platform.OS === 'android';
  const headerH = Math.max(s(46), insets.top + s(12)) + s(28);
  const chipH = s(android ? 32 : 25);
  const toolSize = s(android ? 64 : 54);
  const bottomGap = android ? s(20) : pinnedBottom(scale, insets.bottom);
  const sliderBlock = activeTool === 'rotate' ? s(44) : 0;
  const belowPhoto = s(45 + 26 + 21 + 27 + 51) + chipH + toolSize + sliderBlock + bottomGap + (failed ? s(28) : 0);
  const availablePhoto = height - headerH - belowPhoto;
  const photoH = android ? Math.max(s(140), availablePhoto) : Math.min(s(535), Math.max(s(140), availablePhoto));

  const onStageLayout = (w: number, h: number) => {
    setStage({ w, h });
    stageRef.current = { w, h };
    if (!measured.current && w > 0 && h > 0 && sizeRef.current) {
      measured.current = true;
      placeCrop(ratioRef.current);
    }
  };

  const photoBox = () => {
    const size = sizeRef.current;
    const stageNow = stageRef.current;
    if (!size || stageNow.w <= 0 || stageNow.h <= 0) return { x: 0, y: 0, width: stageNow.w, height: stageNow.h };
    const visible = visibleSize(size.width, size.height, rotationDegrees(quarterRef.current, straightRef.current));
    return letterbox(stageNow.w, stageNow.h, visible.width, visible.height);
  };

  const placeCrop = (next: RatioId) => {
    const size = sizeRef.current;
    const stageNow = stageRef.current;
    if (!size || stageNow.w <= 0 || stageNow.h <= 0) return;
    const visible = visibleSize(size.width, size.height, rotationDegrees(quarterRef.current, straightRef.current));
    const frame = cropFrame(stageNow.w, stageNow.h, visible.width, visible.height, RATIO_VALUE[next]);
    cropRef.current = frame;
    setCrop(frame);
  };

  useEffect(() => {
    if (!imageSize || stage.w <= 0 || stage.h <= 0 || cropRef.current.w > 0) return;
    placeCrop(ratioRef.current);
  }, [imageSize, stage.w, stage.h, at]);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => activeToolRef.current === 'crop',
        onMoveShouldSetPanResponder: () => activeToolRef.current === 'crop',
        onPanResponderGrant: (event) => {
          const handle = hitTestCrop(cropRef.current, event.nativeEvent.locationX, event.nativeEvent.locationY, 28);
          if (!handle) return;
          drag.current = { handle, start: { ...cropRef.current } };
        },
        onPanResponderMove: (_, gesture) => {
          if (!drag.current) return;
          const box = photoBox();
          const localStart = {
            x: drag.current.start.x - box.x,
            y: drag.current.start.y - box.y,
            w: drag.current.start.w,
            h: drag.current.start.h,
          };
          const moved = resizeCrop(localStart, gesture.dx, gesture.dy, drag.current.handle, RATIO_VALUE[ratioRef.current], box.width, box.height);
          const next = { x: moved.x + box.x, y: moved.y + box.y, w: moved.w, h: moved.h };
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
    setFailed(false);
    setActiveTool('crop');
    activeToolRef.current = 'crop';
    setRatio(next);
    ratioRef.current = next;
    placeCrop(next);
  };

  const rotate = () => {
    if (!sourceImage) return;
    setFailed(false);
    const staying = activeToolRef.current === 'rotate';
    const tool = staying ? 'rotate' : nextActiveTool(activeToolRef.current, 'rotate');
    activeToolRef.current = tool;
    setActiveTool(tool);
    if (tool !== 'rotate') return;
    const next = (quarterRef.current + 1) % 4;
    const size = sizeRef.current;
    const stageNow = stageRef.current;
    if (size && stageNow.w > 0 && stageNow.h > 0) {
      const before = visibleSize(size.width, size.height, rotationDegrees(quarterRef.current, straightRef.current));
      const norm = normalizedCrop(cropRef.current, stageNow.w, stageNow.h, before.width, before.height);
      const after = visibleSize(size.width, size.height, rotationDegrees(next, straightRef.current));
      const box = letterbox(stageNow.w, stageNow.h, after.width, after.height);
      const frame = {
        x: box.x + norm.x * box.width,
        y: box.y + norm.y * box.height,
        w: norm.w * box.width,
        h: norm.h * box.height,
      };
      cropRef.current = frame;
      setCrop(frame);
    }
    quarterRef.current = next;
    setQuarter(next);
    const edit = currentEdit();
    logPhotoStage('rotate', {
      ...edit,
      width: size?.width ?? 0,
      height: size?.height ?? 0,
      orientation: 1,
    });
  };

  const currentEdit = (): PhotoEdit => {
    const size = sizeRef.current;
    const rotation = rotationDegrees(quarterRef.current, straightRef.current);
    const visible = size ? visibleSize(size.width, size.height, rotation) : { width: 1, height: 1 };
    return {
      rotation_deg: rotation,
      flip_h: false,
      crop: normalizedCrop(cropRef.current, stageRef.current.w, stageRef.current.h, visible.width, visible.height),
      aspect: ratioRef.current,
      enhance: enhancedRef.current,
    };
  };

  const toggleEnhance = () => {
    if (!sourceImage) return;
    if (enhancedRef.current) {
      enhanceTicket.current += 1;
      enhancedRef.current = false;
      setEnhanced(false);
      setEnhanceNotice(false);
      logPhotoStage('enhance', { ...currentEdit(), enhance: false, width: sizeRef.current?.width ?? 0, height: sizeRef.current?.height ?? 0, orientation: 1 });
      return;
    }
    enhancedRef.current = true;
    setEnhanced(true);
    setEnhanceNotice(false);
    const ticket = enhanceTicket.current + 1;
    enhanceTicket.current = ticket;
    const current = sourceImage;
    logPhotoStage('enhance', { ...currentEdit(), enhance: true, width: sizeRef.current?.width ?? 0, height: sizeRef.current?.height ?? 0, orientation: 1 });
    void enhancePhoto(current).then((boosted) => {
      if (ticket !== enhanceTicket.current || !enhancedRef.current) return;
      if (!boosted) {
        setEnhanceNotice(true);
        return;
      }
      setEnhanceUri(boosted.uri);
    });
  };

  const setStraighten = (value: number) => {
    const next = Math.max(-45, Math.min(45, Math.round(value)));
    straightRef.current = next;
    setStraight(next);
  };

  const angleFromX = (x: number) => {
    const width = trackRef.current;
    if (width <= 0) return 0;
    const t = Math.min(1, Math.max(0, x / width));
    return t * 90 - 45;
  };

  const slider = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !busy,
        onMoveShouldSetPanResponder: () => !busy,
        onPanResponderGrant: (event) => setStraighten(angleFromX(event.nativeEvent.locationX)),
        onPanResponderMove: (event) => setStraighten(angleFromX(event.nativeEvent.locationX)),
      }),
    [busy],
  );

  const findItems = async () => {
    if (busy || !ready || !sourceImage) return;
    const allowed = await assertSearchAllowed(getProfile().plan);
    if (!allowed) {
      requestSearchLimit();
      router.replace('/home');
      return;
    }
    clearPipeline();
    const size = sizeRef.current;
    const id = photoIdRef.current;
    const rotation = rotationDegrees(quarterRef.current, straightRef.current);
    const visible = size ? visibleSize(size.width, size.height, rotation) : { width: 1, height: 1 };
    const edit: PhotoEdit = {
      rotation_deg: rotation,
      flip_h: false,
      crop: size
        ? normalizedCrop(cropRef.current, stageRef.current.w, stageRef.current.h, visible.width, visible.height)
        : { x: 0, y: 0, w: 1, h: 1 },
      aspect: ratioRef.current,
      enhance: enhancedRef.current,
    };
    logPhotoStage('find-items', { ...edit, width: size?.width ?? 0, height: size?.height ?? 0, orientation: 1 });
    setBusy(true);
    setFailed(false);
    const renderLimited = async (next: PhotoEdit) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      try {
        return await renderPhoto(id as string, next, controller.signal);
      } finally {
        clearTimeout(timer);
      }
    };
    try {
      let editedUri = '';
      let applied = edit;
      if (id) {
        try {
          editedUri = (await renderLimited(edit)).edited_url;
        } catch {
          if (edit.enhance) {
            try {
              applied = { ...edit, enhance: false };
              editedUri = (await renderLimited(applied)).edited_url;
              setEnhanceNotice(true);
              logPhotoStage('enhance-fallback', { ...applied, width: size?.width ?? 0, height: size?.height ?? 0, orientation: 1 });
            } catch {
              editedUri = '';
            }
          }
        }
      }
      if (!editedUri) {
        const local = await renderEditLocal(sourceImage, applied);
        if (!local) {
          setFailed(true);
          return;
        }
        editedUri = local.uri;
        logPhotoStage('local-edit', { ...applied, width: local.width, height: local.height, orientation: 1 });
      }
      setSearchPhoto(editedUri);
      if (id && photoApiConfigured()) {
        setPendingAnalysis({ photoId: id, edit: applied });
        router.push({ pathname: '/analyzing', params: { check: '1' } });
      } else {
        router.push('/analyzing');
      }
    } catch {
      setFailed(true);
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
            {...(activeTool === 'crop' && !busy ? responder.panHandlers : {})}
            style={{
              width: s(android ? 340 : 320),
              height: photoH,
              borderRadius: s(42),
              overflow: 'hidden',
              backgroundColor: PREVIEW,
            }}>
            <View style={StyleSheet.absoluteFill}>
              {sourceImage ? (
                <RotatedPreview
                  uri={!comparing && enhanced && enhanceUri ? enhanceUri : sourceImage}
                  width={imageSize?.width ?? 0}
                  height={imageSize?.height ?? 0}
                  rotation={rotationDegrees(quarter, straight)}
                  enhanced={!comparing && enhanced && !enhanceUri}
                  stageW={stage.w}
                  stageH={stage.h}
                  onReady={() => setFailed(false)}
                  onSize={(width, height) => {
                    if (width <= 0 || height <= 0) return;
                    if (bakedUri.current && bakedUri.current === sourceImage) return;
                    const current = sizeRef.current;
                    const swapped = !!current && current.width === height && current.height === width && width !== height;
                    if (current && !swapped) return;
                    sizeRef.current = { width, height };
                    setImageSize({ width, height });
                    if (swapped) logPhotoStage('preview-orientation', { width, height, orientation: 'displayed' });
                  }}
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
            {activeTool === 'crop' && crop.w > 0 ? <CropOverlay crop={crop} scale={scale} /> : null}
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
                disabled={!sourceImage}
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
            isActive={activeTool === 'crop'}
            disabled={!sourceImage || busy}
            scale={scale}
            onPress={() => {
              setFailed(false);
              const tool = nextActiveTool(activeToolRef.current, 'crop');
              activeToolRef.current = tool;
              setActiveTool(tool);
              if (tool === 'crop') placeCrop(ratioRef.current);
            }}
          />
          <ToolButton
            label={t('scan.rotate')}
            icon={require('@/assets/images/adjust/rotate.png')}
            isActive={activeTool === 'rotate'}
            disabled={!sourceImage || busy}
            scale={scale}
            onPress={rotate}
          />
          <ToolButton
            label={t('scan.enhance')}
            icon={require('@/assets/images/adjust/enhance.png')}
            isActive={enhanced}
            tone="toggle"
            disabled={!sourceImage || busy}
            scale={scale}
            onPress={() => {
              if (enhanceHold.current) {
                enhanceHold.current = false;
                return;
              }
              setFailed(false);
              toggleEnhance();
            }}
            onPressIn={() => {
              if (!enhancedRef.current) return;
              enhanceTimer.current = setTimeout(() => {
                enhanceHold.current = true;
                setComparing(true);
              }, 180);
            }}
            onPressOut={() => {
              if (enhanceTimer.current) clearTimeout(enhanceTimer.current);
              setComparing(false);
            }}
          />
        </View>

        {activeTool === 'rotate' ? (
        <View style={{ height: sliderBlock, paddingHorizontal: s(48), justifyContent: 'center' }}>
          <View
            onLayout={(event) => {
              const width = event.nativeEvent.layout.width;
              trackRef.current = width;
              setTrackWidth(width);
            }}
            {...(busy ? {} : slider.panHandlers)}
            style={{ height: s(28), justifyContent: 'center' }}>
            <View style={{ height: 2, borderRadius: 1, backgroundColor: 'rgba(18,18,18,0.18)' }} />
            <View
              style={{
                position: 'absolute',
                left: Math.min(trackWidth, Math.max(0, ((straight + 45) / 90) * trackWidth)) - s(7),
                width: s(14),
                height: s(14),
                borderRadius: s(7),
                backgroundColor: palette.text,
              }}
            />
          </View>
          <Text style={[styles.degree, androidCenter, { fontSize: s(11) }]}>
            {straight > 0 ? `+${straight}°` : `${straight}°`}
          </Text>
        </View>
        ) : null}

        {enhanceNotice ? (
          <Text style={[styles.error, androidCenter, { fontSize: s(12), marginBottom: s(8), paddingHorizontal: s(24) }]}>
            {t('scan.enhanceKept')}
          </Text>
        ) : null}
        {failed ? (
          <Text style={[styles.error, androidCenter, { fontSize: s(12), marginBottom: s(8), paddingHorizontal: s(24) }]}>
            {t('scan.editFailed')}
          </Text>
        ) : null}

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

function RotatedPreview({
  uri,
  width,
  height,
  rotation,
  enhanced,
  stageW,
  stageH,
  onReady,
  onSize,
}: {
  uri: string;
  width: number;
  height: number;
  rotation: number;
  enhanced: boolean;
  stageW: number;
  stageH: number;
  onReady: () => void;
  onSize: (width: number, height: number) => void;
}) {
  if (stageW <= 0 || stageH <= 0) return null;
  const known = width > 0 && height > 0;
  const visible = known ? visibleSize(width, height, rotation) : { width: stageW, height: stageH };
  const box = known ? letterbox(stageW, stageH, visible.width, visible.height) : { x: 0, y: 0, width: stageW, height: stageH };
  const drawnScale = known ? box.width / visible.width : 1;
  const imageW = known ? width * drawnScale : box.width;
  const imageH = known ? height * drawnScale : box.height;
  return (
    <View style={{ position: 'absolute', left: box.x, top: box.y, width: box.width, height: box.height, overflow: 'hidden' }}>
      <View
        key={`${rotation}-${enhanced ? 'on' : 'off'}`}
        collapsable={false}
        style={{
          position: 'absolute',
          width: imageW,
          height: imageH,
          left: (box.width - imageW) / 2,
          top: (box.height - imageH) / 2,
          transform: [{ rotate: `${rotation}deg` }],
        }}>
        <Image
          key={uri}
          source={{ uri }}
          contentFit={known ? 'fill' : 'contain'}
          onLoad={(event) => {
            onReady();
            onSize(event.source?.width ?? 0, event.source?.height ?? 0);
          }}
          style={{ width: imageW, height: imageH }}
        />
      </View>
    </View>
  );
}

function ToolButton({
  icon,
  label,
  isActive,
  onPress,
  disabled,
  scale,
  tone = 'mode',
  onPressIn,
  onPressOut,
}: {
  icon: number;
  label: string;
  isActive: boolean;
  onPress: () => void;
  disabled?: boolean;
  scale: number;
  tone?: 'mode' | 'toggle';
  onPressIn?: () => void;
  onPressOut?: () => void;
}) {
  const s = (value: number) => value * scale;
  const [flash, setFlash] = useState(false);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idle = !isActive;
  const modeOn = isActive && tone === 'mode';
  const toggleOn = isActive && tone === 'toggle';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isActive, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        setFlash(true);
        if (flashTimer.current) clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(() => setFlash(false), 100);
        onPressIn?.();
      }}
      onPressOut={() => {
        onPressOut?.();
      }}
      style={[
        styles.tool,
        {
          width: s(Platform.OS === 'android' ? 64 : 54),
          height: s(Platform.OS === 'android' ? 64 : 54),
          borderRadius: s(Platform.OS === 'android' ? 18 : 16),
          backgroundColor: modeOn ? palette.grid : palette.white,
          borderWidth: idle ? 1 : 2,
          borderColor: idle ? palette.textSubtle : palette.text,
          opacity: disabled ? 0.5 : flash ? 0.72 : 1,
        },
      ]}>
      {toggleOn ? (
        <View
          style={{
            position: 'absolute',
            top: s(6),
            right: s(6),
            width: s(6),
            height: s(6),
            borderRadius: s(3),
            backgroundColor: palette.text,
          }}
        />
      ) : null}
      <Image source={icon} contentFit="contain" style={{ width: s(20), height: s(20) }} />
      <Text
        style={[
          styles.toolLabel,
          androidCenter,
          { fontSize: s(10), marginTop: s(2), fontFamily: isActive ? sf.semibold : sf.medium },
        ]}>
        {label}
      </Text>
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
  degree: {
    textAlign: 'center',
    fontFamily: sf.medium,
    color: palette.text,
    fontWeight: '400',
    marginTop: 2,
  },
  error: {
    textAlign: 'center',
    fontFamily: sf.medium,
    color: palette.text,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
});
