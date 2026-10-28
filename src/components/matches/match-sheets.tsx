import { Image } from '@/components/sharp-image';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { centeredInput } from '@/lib/input-text';
import { androidPillText } from '@/lib/pill-text';
import { CONTENT_GAP } from '@/lib/screen-gap';
import { useProfile } from '@/lib/profile';
import {
  COLOUR_OPTIONS,
  MATCH_KIND_OPTIONS,
  PRICE_CEIL,
  PRICE_FLOOR,
  SIZE_OPTIONS,
  SORT_OPTIONS,
  chipForRange,
  rangeForChip,
  type ColourId,
  type Condition,
  type MatchFilterState,
  type MatchKind,
  type PriceChip,
  type SortId,
} from '@/lib/matches';

const INK = '#121212';
const GREEN = '#60BA6A';
const FIELD = '#E4E4E4';
const TRACK = '#E6E6E6';
const MUTED = '#8A8A8A';

const HANDLE = require('@/assets/images/matches/handle.png');
const CLOSE = require('@/assets/images/matches/dismiss.png');
const LOCK = require('@/assets/images/matches/lock.png');
const BOLT = require('@/assets/images/matches/bolt.png');

const ADVANCED = [
  { label: 'matches.size', source: require('@/assets/images/matches/size.png') },
  { label: 'matches.colors', source: require('@/assets/images/matches/colors.png') },
  { label: 'matches.sale', source: require('@/assets/images/matches/sale.png') },
  { label: 'matches.eco', source: require('@/assets/images/matches/leaf.png') },
] as const;

const KIND_KEY = {
  exact: 'matches.exact',
  close: 'matches.close',
  similar: 'matches.similar',
  dupe: 'matches.dupe',
} as const;

const SORT_COPY = {
  best: { title: 'matches.sortBest', subtitle: 'matches.sortBestSub' },
  low: { title: 'matches.sortLow' },
  high: { title: 'matches.sortHigh' },
  newest: { title: 'matches.sortNew' },
} as const;

const webBlur = Platform.select({
  web: { backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' } as ViewStyle,
  default: {},
});

type SheetFrameProps = {
  visible: boolean;
  width: number;
  scale: number;
  bottom: number;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
};

export function SortSheet({
  visible,
  width,
  scale,
  bottom,
  initial,
  onApply,
  onClose,
}: {
  visible: boolean;
  width: number;
  scale: number;
  bottom: number;
  initial: SortId;
  onApply: (sort: SortId) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const [selected, setSelected] = useState(initial);
  const open = useRef(false);

  useEffect(() => {
    if (visible && !open.current) setSelected(initial);
    open.current = visible;
  }, [initial, visible]);

  return (
    <SheetFrame
      visible={visible}
      width={width}
      scale={scale}
      bottom={bottom}
      onClose={onClose}
      footer={
        <>
          <SheetButton scale={scale} label={t('common.cancel')} onPress={onClose} />
          <SheetButton scale={scale} label={t('common.apply')} primary onPress={() => onApply(selected)} />
        </>
      }>
      <Text style={[styles.sheetTitle, { fontSize: s(22), lineHeight: s(28), marginTop: s(6), marginHorizontal: s(22) }]}>
        {t('matches.sortMatches')}
      </Text>
      <View style={{ marginTop: s(8) }}>
        {SORT_OPTIONS.map((option) => {
          const copy = SORT_COPY[option.id];
          const on = selected === option.id;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setSelected(option.id)}
              style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: s(22), paddingVertical: s(13), gap: s(12) }}>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: on ? sf.semibold : sf.medium,
                    fontWeight: '400',
                    fontSize: s(16),
                    lineHeight: s(21),
                    color: palette.text,
                  }}>
                  {t(copy.title)}
                </Text>
                {'subtitle' in copy ? (
                  <Text style={[styles.subtitle, { fontSize: s(13), lineHeight: s(18), marginTop: s(2) }]}>{t(copy.subtitle)}</Text>
                ) : null}
              </View>
              <Radio selected={on} size={s(22)} />
            </Pressable>
          );
        })}
      </View>
    </SheetFrame>
  );
}

export function FiltersSheet({
  visible,
  width,
  scale,
  bottom,
  initial,
  onApply,
  onClose,
}: {
  visible: boolean;
  width: number;
  scale: number;
  bottom: number;
  initial: MatchFilterState;
  onApply: (filters: MatchFilterState) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const pro = useProfile().plan !== 'Free';
  const s = (value: number) => value * scale;
  const [filters, setFilters] = useState(initial);
  const open = useRef(false);
  const nudge = useSharedValue(0);

  useEffect(() => {
    if (visible && !open.current) setFilters(initial);
    open.current = visible;
  }, [initial, visible]);
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: nudge.value }] }));

  const toggleKind = (kind: MatchKind) => {
    const kinds = filters.kinds.includes(kind) ? filters.kinds.filter((item) => item !== kind) : [...filters.kinds, kind];
    setFilters({ ...filters, kinds });
  };
  const toggleSize = (size: string) => {
    const sizes = filters.sizes.includes(size) ? filters.sizes.filter((item) => item !== size) : [...filters.sizes, size];
    setFilters({ ...filters, sizes });
  };
  const toggleColour = (colour: ColourId) => {
    const colours = filters.colours.includes(colour) ? filters.colours.filter((item) => item !== colour) : [...filters.colours, colour];
    setFilters({ ...filters, colours });
  };
  const toggleCondition = (condition: Condition) => {
    const conditions = filters.conditions.includes(condition)
      ? filters.conditions.filter((item) => item !== condition)
      : [...filters.conditions, condition];
    setFilters({ ...filters, conditions });
  };
  const selectPrice = (chip: Exclude<PriceChip, 'custom'>) => {
    const range = rangeForChip(chip);
    if (!range) return;
    setFilters({ ...filters, priceChip: chip, ...range });
  };
  const commitRange = (minPrice: number, maxPrice: number) => {
    const min = clamp(Math.min(minPrice, maxPrice), PRICE_FLOOR, PRICE_CEIL);
    const max = clamp(Math.max(minPrice, maxPrice), PRICE_FLOOR, PRICE_CEIL);
    setFilters({ ...filters, minPrice: min, maxPrice: max, priceChip: chipForRange(min, max) });
  };
  const jiggle = () => {
    nudge.value = withSequence(
      withTiming(-7, { duration: 70 }),
      withTiming(7, { duration: 70 }),
      withTiming(-5, { duration: 60 }),
      withTiming(4, { duration: 60 }),
      withTiming(0, { duration: 70 }),
    );
  };

  return (
    <SheetFrame
      visible={visible}
      width={width}
      scale={scale}
      bottom={bottom}
      onClose={onClose}
      footer={
        <>
          <SheetButton scale={scale} label={t('common.cancel')} onPress={onClose} />
          <SheetButton scale={scale} label={t('matches.showResults')} primary onPress={() => onApply(filters)} />
        </>
      }>
      <SectionTitle scale={scale} first>
        {t('matches.matchType')}
      </SectionTitle>
      <View style={{ marginTop: s(14), paddingHorizontal: s(22), gap: s(12) }}>
        {[MATCH_KIND_OPTIONS.slice(0, 2), MATCH_KIND_OPTIONS.slice(2)].map((row) => (
          <View key={row[0].id} style={{ flexDirection: 'row', gap: s(12) }}>
            {row.map((option) => (
              <ChoiceChip
                key={option.id}
                scale={scale}
                label={t(KIND_KEY[option.id])}
                selected={filters.kinds.includes(option.id)}
                onPress={() => toggleKind(option.id)}
              />
            ))}
          </View>
        ))}
      </View>

      <SectionTitle scale={scale}>{t('matches.price')}</SectionTitle>
      <View style={[styles.wrap, { gap: s(8), marginTop: s(12), paddingHorizontal: s(22) }]}>
        <ChoiceChip scale={scale} label={t('common.any')} selected={filters.priceChip === 'any'} onPress={() => selectPrice('any')} />
        <ChoiceChip scale={scale} label={t('matches.under50')} selected={filters.priceChip === 'under50'} onPress={() => selectPrice('under50')} />
        <ChoiceChip scale={scale} label={t('matches.mid')} selected={filters.priceChip === 'mid'} onPress={() => selectPrice('mid')} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(10), marginTop: s(12), paddingHorizontal: s(22) }}>
        <PriceField scale={scale} value={filters.minPrice} onChange={(value) => commitRange(value, filters.maxPrice)} />
        <Text style={[styles.to, { fontSize: s(14) }]}>{t('common.to')}</Text>
        <PriceField scale={scale} value={filters.maxPrice} onChange={(value) => commitRange(filters.minPrice, value)} />
      </View>
      <RangeSlider scale={scale} low={filters.minPrice} high={filters.maxPrice} onChange={commitRange} />

      <SectionTitle scale={scale}>{t('matches.condition')}</SectionTitle>
      <View style={[styles.wrap, { gap: s(8), marginTop: s(12), paddingHorizontal: s(22) }]}>
        <ChoiceChip scale={scale} label={t('common.new')} selected={filters.conditions.includes('new')} onPress={() => toggleCondition('new')} />
        <ChoiceChip
          scale={scale}
          label={t('common.preOwned')}
          selected={filters.conditions.includes('preOwned')}
          onPress={() => toggleCondition('preOwned')}
        />
      </View>

      {pro ? (
        <ProFilters scale={scale} filters={filters} onSize={toggleSize} onColour={toggleColour} onSustainable={() => setFilters({ ...filters, sustainable: !filters.sustainable })} onSale={() => setFilters({ ...filters, onSale: !filters.onSale })} />
      ) : null}

      {pro ? null : (
        <>
          <View style={{ marginTop: s(26), marginHorizontal: s(22), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[styles.section, { fontSize: s(18), lineHeight: s(23) }]}>{t('matches.advanced')}</Text>
            <Animated.View style={[pillStyle, styles.proPill, { height: s(24), borderRadius: s(12), paddingHorizontal: s(8), gap: s(4) }]}>
              <Image source={BOLT} contentFit="contain" style={{ width: s(9), height: s(13) }} />
              <Text style={[{ fontFamily: sf.semibold, fontWeight: '400', fontSize: s(12), color: palette.white }, androidPillText]}>
                {t('common.pro')}
              </Text>
            </Animated.View>
          </View>
          <View style={{ marginTop: s(12), marginHorizontal: s(22), borderRadius: s(16), backgroundColor: palette.background, overflow: 'hidden' }}>
            {ADVANCED.map((row, index) => (
              <Pressable
                key={row.label}
                accessibilityRole="button"
                accessibilityLabel={`${t(row.label)}, ${t('common.pro')}`}
                onPress={jiggle}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: s(10),
                  paddingHorizontal: s(14),
                  height: s(48),
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: palette.grid,
                }}>
                <Image source={row.source} contentFit="contain" style={{ width: s(20), height: s(20) }} />
                <Text style={{ flex: 1, fontFamily: sf.medium, fontWeight: '400', fontSize: s(14), color: palette.text }} numberOfLines={1}>
                  {t(row.label)}
                </Text>
                <Image source={LOCK} contentFit="contain" style={{ width: s(16), height: s(16) }} />
              </Pressable>
            ))}
          </View>
        </>
      )}
    </SheetFrame>
  );
}

function ProFilters({
  scale,
  filters,
  onSize,
  onColour,
  onSustainable,
  onSale,
}: {
  scale: number;
  filters: MatchFilterState;
  onSize: (size: string) => void;
  onColour: (colour: ColourId) => void;
  onSustainable: () => void;
  onSale: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <>
      <SectionTitle scale={scale}>{t('matches.sizeTitle')}</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s(8), marginTop: s(12), paddingHorizontal: s(22) }}>
        {SIZE_OPTIONS.map((size) => {
          const selected = filters.sizes.includes(size);
          return (
            <Pressable
              key={size}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSize(size)}
              style={{
                minWidth: s(40),
                height: s(36),
                paddingHorizontal: s(12),
                borderRadius: s(18),
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected ? INK : palette.white,
                borderWidth: 1,
                borderColor: selected ? INK : '#D9D9D9',
              }}>
              <Text style={{ fontFamily: sf.medium, fontWeight: '400', fontSize: s(14), color: selected ? palette.white : palette.text }}>{size}</Text>
            </Pressable>
          );
        })}
      </View>
      <SectionTitle scale={scale}>{t('matches.colourTitle')}</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s(12), marginTop: s(14), paddingHorizontal: s(22) }}>
        {COLOUR_OPTIONS.map((colour) => {
          const selected = filters.colours.includes(colour.id);
          return (
            <Pressable
              key={colour.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onColour(colour.id)}
              style={{
                width: s(32),
                height: s(32),
                borderRadius: s(16),
                backgroundColor: colour.swatch,
                borderWidth: colour.id === 'white' ? 1 : 0,
                borderColor: '#D0D0D0',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              {selected ? <Check size={s(12)} color={colour.id === 'white' || colour.id === 'beige' || colour.id === 'pink' || colour.id === 'blue' ? INK : palette.white} /> : null}
            </Pressable>
          );
        })}
      </View>
      <FilterToggle scale={scale} title={t('matches.sustainable')} body={t('matches.sustainableBody')} on={filters.sustainable} onPress={onSustainable} />
      <FilterToggle scale={scale} title={t('matches.onSale')} body={t('matches.onSaleBody')} on={filters.onSale} onPress={onSale} />
    </>
  );
}

function FilterToggle({
  scale,
  title,
  body,
  on,
  onPress,
}: {
  scale: number;
  title: string;
  body: string;
  on: boolean;
  onPress: () => void;
}) {
  const s = (value: number) => value * scale;
  return (
    <View style={{ marginTop: s(26), marginHorizontal: s(22), flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ flex: 1, marginRight: s(12) }}>
        <Text style={[styles.section, { fontSize: s(18), lineHeight: s(23) }]}>{title}</Text>
        <Text style={{ fontFamily: sf.regular, fontWeight: '400', fontSize: s(13), lineHeight: s(17), color: '#8A8A8A', marginTop: s(4) }}>{body}</Text>
      </View>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={title}
        accessibilityState={{ checked: on }}
        onPress={onPress}
        style={{
          width: s(52),
          height: s(32),
          borderRadius: s(16),
          backgroundColor: on ? GREEN : '#D9D9D9',
          justifyContent: 'center',
          paddingHorizontal: s(3),
        }}>
        <View
          style={{
            width: s(26),
            height: s(26),
            borderRadius: s(13),
            backgroundColor: palette.white,
            alignSelf: on ? 'flex-end' : 'flex-start',
          }}
        />
      </Pressable>
    </View>
  );
}

function SheetFrame({ visible, width, scale, bottom, onClose, children, footer }: SheetFrameProps) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <Modal visible={visible} onRequestClose={onClose} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel={t('common.dismiss')} onPress={onClose} style={[styles.overlay, webBlur]} />
        <View
          style={{
            width,
            maxHeight: '92%',
            backgroundColor: palette.white,
            borderTopLeftRadius: s(50),
            borderTopRightRadius: s(50),
            overflow: 'hidden',
          }}>
          <View style={{ alignItems: 'center', paddingTop: s(22), height: s(48), marginBottom: s(CONTENT_GAP) }}>
            <Image source={HANDLE} contentFit="fill" style={{ width: s(84), height: s(5) }} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              hitSlop={12}
              onPress={onClose}
              style={{ position: 'absolute', right: s(22), top: s(26) }}>
              <Image source={CLOSE} contentFit="contain" style={{ width: s(14), height: s(14) }} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
            {children}
            <View style={{ height: s(16) }} />
          </ScrollView>
          <View
            style={{
              flexDirection: 'row',
              gap: s(14),
              paddingHorizontal: s(22),
              paddingTop: s(16),
              paddingBottom: bottom + s(16),
            }}>
            {footer}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function SheetButton({
  scale,
  label,
  primary,
  onPress,
}: {
  scale: number;
  label: string;
  primary?: boolean;
  onPress: () => void;
}) {
  const s = (value: number) => value * scale;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        {
          flex: primary ? 3 : 2,
          height: s(51),
          borderRadius: s(26),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: primary ? INK : palette.white,
          borderWidth: primary ? 0 : 1,
          borderColor: '#CACACA',
        },
        pressed && { opacity: 0.86 },
      ]}>
      <Text style={{ fontFamily: sf.semibold, fontWeight: '400', fontSize: s(16), color: primary ? palette.white : palette.text }}>
        {label}
      </Text>
    </Pressable>
  );
}

function SectionTitle({ scale, first, children }: { scale: number; first?: boolean; children: string }) {
  const s = (value: number) => value * scale;
  return (
    <Text style={[styles.section, { fontSize: s(18), lineHeight: s(23), marginTop: first ? s(18) : s(26), marginHorizontal: s(22) }]}>
      {children}
    </Text>
  );
}

function ChoiceChip({
  scale,
  label,
  selected,
  onPress,
}: {
  scale: number;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const s = (value: number) => value * scale;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        height: s(36),
        paddingLeft: s(14),
        paddingRight: s(8),
        borderRadius: s(18),
        backgroundColor: palette.white,
        borderWidth: 1,
        borderColor: selected ? INK : '#D9D9D9',
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(8),
      }}>
      <Text style={[{ fontFamily: sf.medium, fontWeight: '400', fontSize: s(14), color: palette.text }, androidPillText]}>{label}</Text>
      <Mark selected={selected} size={s(18)} />
    </Pressable>
  );
}

function Radio({ selected, size }: { selected: boolean; size: number }) {
  if (selected) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' }}>
        <Check size={size * 0.46} color={palette.white} />
      </View>
    );
  }
  return <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderColor: '#D0D0D0' }} />;
}

function Mark({ selected, size }: { selected: boolean; size: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: selected ? INK : 'transparent',
        borderWidth: selected ? 0 : 1.5,
        borderColor: '#C8C8C8',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {selected ? <Check size={size * 0.46} color={palette.white} /> : null}
    </View>
  );
}

function Check({ size, color }: { size: number; color: string }) {
  return (
    <View
      style={{
        width: size,
        height: size * 0.55,
        borderLeftWidth: 1.6,
        borderBottomWidth: 1.6,
        borderColor: color,
        transform: [{ rotate: '-45deg' }],
        marginTop: -size * 0.12,
      }}
    />
  );
}

function PriceField({ scale, value, onChange }: { scale: number; value: number; onChange: (value: number) => void }) {
  const s = (value: number) => value * scale;
  return (
    <View
      style={{
        flex: 1,
        height: s(44),
        borderRadius: s(12),
        borderWidth: 1,
        borderColor: FIELD,
        backgroundColor: palette.white,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: s(14),
      }}>
      <Text style={[{ fontFamily: sf.medium, fontWeight: '400', fontSize: s(15), color: '#A3A3A3', marginRight: s(6) }, centeredInput]}>$</Text>
      <TextInput
        value={String(Math.round(value))}
        onChangeText={(text) => {
          const digits = text.replace(/[^0-9]/g, '');
          if (!digits) return;
          onChange(Number(digits));
        }}
        keyboardType="number-pad"
        style={[
          centeredInput,
          {
            flex: 1,
            fontFamily: sf.medium,
            fontWeight: '400',
            fontSize: s(15),
            color: palette.text,
            padding: 0,
          },
          Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
        ]}
      />
    </View>
  );
}

function RangeSlider({
  scale,
  low,
  high,
  onChange,
}: {
  scale: number;
  low: number;
  high: number;
  onChange: (low: number, high: number) => void;
}) {
  const s = (value: number) => value * scale;
  const thumb = s(14);
  const widthRef = useRef(1);
  const lowRef = useRef(low);
  const highRef = useRef(high);
  const onChangeRef = useRef(onChange);
  lowRef.current = low;
  highRef.current = high;
  onChangeRef.current = onChange;
  const grantLow = useRef(low);
  const grantHigh = useRef(high);

  const toValue = (dx: number, origin: number) => {
    const span = PRICE_CEIL - PRICE_FLOOR;
    return clamp(Math.round(origin + (dx / widthRef.current) * span), PRICE_FLOOR, PRICE_CEIL);
  };

  const lowPan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          grantLow.current = lowRef.current;
        },
        onPanResponderMove: (_event, gesture) => {
          onChangeRef.current(Math.min(toValue(gesture.dx, grantLow.current), highRef.current), highRef.current);
        },
      }),
    [],
  );
  const highPan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          grantHigh.current = highRef.current;
        },
        onPanResponderMove: (_event, gesture) => {
          onChangeRef.current(lowRef.current, Math.max(toValue(gesture.dx, grantHigh.current), lowRef.current));
        },
      }),
    [],
  );

  const span = PRICE_CEIL - PRICE_FLOOR;
  const lowRatio = (low - PRICE_FLOOR) / span;
  const highRatio = (high - PRICE_FLOOR) / span;
  const [trackWidth, setTrackWidth] = useState(0);

  return (
    <View style={{ marginTop: s(16), marginHorizontal: s(22), height: thumb }}>
      <View
        onLayout={(event) => {
          const next = Math.max(1, event.nativeEvent.layout.width);
          widthRef.current = next;
          setTrackWidth(next);
        }}
        style={{ flex: 1, marginHorizontal: thumb / 2, justifyContent: 'center' }}>
        <View style={{ height: s(4), borderRadius: s(2), backgroundColor: TRACK }} />
        <View
          style={{
            position: 'absolute',
            left: lowRatio * trackWidth,
            width: Math.max(0, (highRatio - lowRatio) * trackWidth),
            height: s(4),
            backgroundColor: INK,
            borderRadius: s(2),
          }}
        />
      </View>
      <View {...lowPan.panHandlers} style={[thumbStyle(thumb), { left: lowRatio * trackWidth }]} />
      <View {...highPan.panHandlers} style={[thumbStyle(thumb), { left: highRatio * trackWidth }]} />
    </View>
  );
}

function thumbStyle(size: number): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: palette.white,
    borderWidth: 2,
    borderColor: INK,
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(120, 120, 120, 0.38)',
  },
  sheetTitle: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  subtitle: {
    fontFamily: sf.regular,
    color: MUTED,
    fontWeight: '400',
  },
  section: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  to: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  proPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
  },
});
