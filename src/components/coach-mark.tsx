import { Modal, Platform, Pressable, StatusBar, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { TOUR_STEPS } from '@/lib/intro';

const androidCount = Platform.OS === 'android' ? { includeFontPadding: false as const } : null;

const BODY = '#8A8A8A';
const DOT = '#D5D5D5';
const DIM = 'rgba(72, 72, 72, 0.55)';

const cardShadow = Platform.select({
  web: { boxShadow: '0px 10px 28px rgba(0, 0, 0, 0.16)' },
  default: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
}) as ViewStyle;

export type TourRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function CoachMark({
  scale,
  rect,
  radius,
  pad = 4,
  frameLeft,
  frameWidth,
  avoidBottom = 16,
  step,
  title,
  body,
  action,
  arrow,
  onNext,
  onSkip,
}: {
  scale: number;
  rect: TourRect | null;
  radius: number;
  pad?: number;
  frameLeft: number;
  frameWidth: number;
  avoidBottom?: number;
  step: number;
  title?: string;
  body?: string;
  action: string;
  arrow: 'up' | 'down';
  onNext: () => void;
  onSkip: () => void;
}) {
  const { t } = useTranslation();
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = (value: number) => value * scale;
  // Android's measured y starts under the status bar. This modal is translucent and
  // starts at the top of the screen, so the hole has to move down by that inset.
  const androidTop =
    Platform.OS === 'android'
      ? Math.max(insets.top, initialWindowMetrics?.insets.top ?? 0, StatusBar.currentHeight ?? 0)
      : 0;
  const hole = rect
    ? {
        x: Math.max(0, rect.x - s(pad)),
        y: Math.max(0, rect.y + androidTop - s(pad)),
        width: rect.width + s(pad) * 2,
        height: rect.height + s(pad) * 2,
      }
    : null;
  const tipWidth = Math.max(0, frameWidth - s(40));
  const tipLeft = frameLeft + s(20);
  const tipHeight = title ? s(118) : s(58);
  const clearance = avoidBottom + s(8);
  const belowTop = hole ? hole.y + hole.height + s(10) : 0;
  const aboveTop = hole ? hole.y - tipHeight - s(10) : 0;
  const placeDown = arrow === 'up' && hole != null && belowTop + tipHeight < windowHeight - clearance;
  const tipTop = hole == null ? 0 : placeDown || arrow === 'up' ? (placeDown ? belowTop : Math.max(s(12), aboveTop)) : aboveTop;
  const arrowIsUp = hole != null && tipTop >= hole.y + hole.height - s(4);
  const targetCenter = hole ? hole.x + hole.width / 2 : tipLeft + tipWidth / 2;
  const arrowLeft = Math.min(Math.max(targetCenter - tipLeft - s(7), s(22)), tipWidth - s(36));
  const holeRadius = hole ? Math.min(s(radius) + s(pad), hole.width / 2, hole.height / 2) : 0;

  return (
    <Modal visible onRequestClose={onSkip} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.host}>
        {hole ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: hole.x,
              top: hole.y,
              width: hole.width,
              height: hole.height,
              borderRadius: holeRadius,
              boxShadow: `0 0 0 9999px ${DIM}`,
            }}
          />
        ) : null}
        {hole ? (
          <>
            <Pressable
              accessibilityRole="button"
              onPress={title ? undefined : onNext}
              style={[styles.dim, styles.dimHit, { top: 0, left: 0, right: 0, height: hole.y }]}
            />
            <Pressable
              accessibilityRole="button"
              onPress={title ? undefined : onNext}
              style={[styles.dim, styles.dimHit, { top: hole.y, left: 0, width: hole.x, height: hole.height }]}
            />
            <Pressable
              accessibilityRole="button"
              onPress={title ? undefined : onNext}
              style={[styles.dim, styles.dimHit, { top: hole.y, left: hole.x + hole.width, right: 0, height: hole.height }]}
            />
            <Pressable
              accessibilityRole="button"
              onPress={title ? undefined : onNext}
              style={[styles.dim, styles.dimHit, { top: hole.y + hole.height, left: 0, right: 0, bottom: 0 }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={title ? undefined : action}
              onPress={title ? () => undefined : onNext}
              style={{ position: 'absolute', left: hole.x, top: hole.y, width: hole.width, height: hole.height }}
            />
          </>
        ) : (
          <Pressable accessibilityRole="button" onPress={onSkip} style={[styles.dim, StyleSheet.absoluteFill]} />
        )}
        {hole ? (
          <View
            style={[
              styles.tip,
              cardShadow,
              {
                top: Math.max(s(8), Math.min(tipTop, windowHeight - tipHeight - clearance)),
                zIndex: 2,
                left: tipLeft,
                width: tipWidth,
                borderRadius: s(22),
                paddingHorizontal: s(16),
                paddingTop: s(title ? 14 : 12),
                paddingBottom: s(12),
              },
            ]}>
            <View
              style={[
                styles.arrow,
                arrowIsUp
                  ? { top: s(-6), left: arrowLeft }
                  : { bottom: s(-6), left: arrowLeft },
                { width: s(14), height: s(14), borderRadius: s(2) },
              ]}
            />
            {title ? (
              <View style={styles.titleRow}>
                <Text style={[styles.title, { flex: 1, fontSize: s(16), lineHeight: s(21), marginRight: s(8) }]}>{title}</Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.count,
                    {
                      flexShrink: 0,
                      minWidth: s(44),
                      fontSize: s(12),
                      lineHeight: s(16),
                      textAlign: 'right',
                      ...androidCount,
                    },
                  ]}>
                  {t('coach.step', { current: step + 1, total: TOUR_STEPS })}
                </Text>
              </View>
            ) : null}
            {body ? (
              <Text style={[styles.body, { fontSize: s(13), lineHeight: s(18), marginTop: s(4) }]}>{body}</Text>
            ) : null}
            <View style={[styles.footer, { marginTop: s(title ? 12 : 0) }]}>
              {title ? (
                <Dots scale={scale} step={step} />
              ) : (
                <Text
                  numberOfLines={1}
                  style={[styles.count, { flexShrink: 0, minWidth: s(44), fontSize: s(12), textAlign: 'right', ...androidCount }]}>
                  {t('coach.step', { current: step + 1, total: TOUR_STEPS })}
                </Text>
              )}
              <View style={[styles.actions, { gap: s(14) }]}>
                <Pressable accessibilityRole="button" accessibilityLabel={t('coach.skip')} hitSlop={8} onPress={onSkip}>
                  <Text style={[styles.skip, { fontSize: s(14), lineHeight: s(18) }]}>{t('coach.skip')}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={action}
                  onPress={onNext}
                  style={({ pressed }) => [
                    styles.next,
                    { height: s(30), borderRadius: s(15), paddingHorizontal: s(14) },
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.nextLabel, { fontSize: s(13), lineHeight: s(16) }]}>{action}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function Dots({ scale, step }: { scale: number; step: number }) {
  const s = (value: number) => value * scale;
  return (
    <View style={[styles.dots, { gap: s(5) }]}>
      {Array.from({ length: TOUR_STEPS }, (_, index) => {
        const active = index === step;
        return (
          <View
            key={index}
            style={{
              width: active ? s(16) : s(5),
              height: s(5),
              borderRadius: s(3),
              backgroundColor: active ? palette.text : DOT,
            }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
    overflow: 'visible',
  },
  dim: {
    position: 'absolute',
    backgroundColor: DIM,
  },
  dimHit: {
    backgroundColor: 'transparent',
  },
  tip: {
    position: 'absolute',
    backgroundColor: palette.white,
  },
  arrow: {
    position: 'absolute',
    backgroundColor: palette.white,
    transform: [{ rotate: '45deg' }],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  title: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  count: {
    fontFamily: sf.regular,
    color: BODY,
  },
  body: {
    fontFamily: sf.regular,
    color: BODY,
    fontWeight: '400',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skip: {
    fontFamily: sf.medium,
    color: BODY,
    fontWeight: '400',
  },
  next: {
    backgroundColor: palette.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.86,
  },
});
