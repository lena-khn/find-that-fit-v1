import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SaveCollectionSheet } from '@/components/collections/save-collection-sheet';
import { UnsaveSheet } from '@/components/collections/unsave-sheet';
import { SaveToast } from '@/components/collections/save-toast';
import { HomeTabBar } from '@/components/home/tab-bar';
import { CoachMark, type TourRect } from '@/components/coach-mark';
import { FiltersSheet, SortSheet } from '@/components/matches/match-sheets';
import { MatchPill } from '@/components/matches/match-pill';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { androidPillText } from '@/lib/pill-text';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { toggleItemAlert, useAlertOn } from '@/lib/alerts';
import { goBack, returnTo } from '@/lib/navigation';
import { nextTour, skipTour, useIntro } from '@/lib/intro';
import { unsaveItem } from '@/lib/collections';
import {
  DEFAULT_FILTERS,
  MATCHES,
  MATCH_TABS,
  SECTIONS,
  filterCount,
  formatPrice,
  inTab,
  itemMatches,
  priceLine,
  sortMatches,
  type MatchItem,
  type MatchTab,
  type SortId,
} from '@/lib/matches';
import { productDetail } from '@/lib/product-detail';
import { getShopProduct, usePipelineMatches } from '@/lib/pipeline-session';
import { useProfile } from '@/lib/profile';
import { useSavedMap } from '@/lib/saved-matches';

const INK = '#2A2A2A';
const MUTED = '#787878';
const BANNER = '#DEDDDA';
const PHOTO = '#C3C3C3';
const KNIT = require('@/assets/images/detect/knit.png');

const TAB_KEY = {
  all: 'matches.all',
  exact: 'matches.exact',
  similar: 'matches.similar',
  dupe: 'matches.dupes',
  preowned: 'common.preOwned',
} as const;

const SECTION_KEY = {
  exact: 'matches.exactSection',
  close: 'matches.closeSection',
  similar: 'matches.similarSection',
  dupe: 'matches.dupes',
} as const;

const SORT_CHIP = {
  best: 'matches.sortBestChip',
  low: 'matches.sortLowChip',
  high: 'matches.sortHighChip',
  newest: 'matches.sortNewChip',
} as const;

const cardShadow = Platform.select({
  web: { boxShadow: '1px 3px 5px rgba(0, 0, 0, 0.1)' },
  default: {
    shadowColor: '#000000',
    shadowOffset: { width: 1, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
  },
}) as ViewStyle;

export default function ResultsScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const tabBottom = pinnedBottom(scale, insets.bottom);
  const tabHeight = s(61);
  const pro = useProfile().plan !== 'Free';
  const intro = useIntro();
  const showFiltersTour = intro.account && !intro.done && intro.step === 4;
  const filtersRef = useRef<View>(null);
  const [filtersRect, setFiltersRect] = useState<TourRect | null>(null);
  const window = useWindowDimensions();
  const frameLeft = Math.max(0, (window.width - column) / 2);
  useEffect(() => {
    if (!showFiltersTour) return;
    const timer = setTimeout(() => {
      filtersRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) setFiltersRect({ x, y, width, height });
      });
    }, 80);
    return () => clearTimeout(timer);
  }, [showFiltersTour]);
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<MatchTab>('all');
  useEffect(() => {
    if (tabParam === 'all' || tabParam === 'exact' || tabParam === 'similar' || tabParam === 'dupe' || tabParam === 'preowned') setTab(tabParam);
  }, [tabParam]);
  const saved = useSavedMap();
  const [sort, setSort] = useState<SortId>('best');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [openSheet, setOpenSheet] = useState<'sort' | 'filters' | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [unsaveId, setUnsaveId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: string; name: string } | null>(null);
  const [alertToast, setAlertToast] = useState(0);
  const sortLabel = t(SORT_CHIP[sort]);
  const preOwnedOnly = filters.conditions.length === 1 && filters.conditions[0] === 'preOwned';

  const liveMatches = usePipelineMatches();
  const pool = liveMatches.length > 0 ? liveMatches : MATCHES;
  const narrowed = useMemo(() => pool.filter((item) => itemMatches(item, filters)), [pool, filters]);
  const counts = useMemo(() => {
    return {
      all: narrowed.length,
      exact: narrowed.filter((item) => inTab(item, 'exact')).length,
      similar: narrowed.filter((item) => inTab(item, 'similar')).length,
      dupe: narrowed.filter((item) => inTab(item, 'dupe')).length,
      preowned: narrowed.filter((item) => inTab(item, 'preowned')).length,
    };
  }, [narrowed]);
  const visible = useMemo(
    () => sortMatches(narrowed.filter((item) => inTab(item, tab)), sort),
    [narrowed, tab, sort],
  );
  const gap = s(12);
  const cardWidth = (column - s(21) * 2 - gap) / 2;

  const back = () => {
    goBack('/detect');
  };

  const onHeart = (id: string) => {
    if (saved[id]) setUnsaveId(id);
    else setSavingId(id);
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1, position: 'relative' }}>
        <View style={{ paddingTop: Math.max(s(46), insets.top + s(12)), paddingBottom: s(CONTENT_GAP) }}>
          <View style={{ height: s(34), justifyContent: 'center' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              hitSlop={12}
              onPress={back}
              style={{ position: 'absolute', left: s(18), zIndex: 1 }}>
              <Image
                source={require('@/assets/images/analyzing/back.png')}
                contentFit="contain"
                style={{ width: s(24), height: s(24) }}
              />
            </Pressable>
            <Text style={[styles.headerTitle, { fontSize: s(17), lineHeight: s(22) }]}>{t('matches.title')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('analyze.itemsFound', { count: 3 })}
              onPress={() => returnTo('/detect')}
              style={{
                position: 'absolute',
                right: s(18),
                width: s(34),
                height: s(34),
                borderRadius: s(8),
                overflow: 'hidden',
                backgroundColor: PHOTO,
              }}>
              <Image source={KNIT} contentFit="cover" style={{ width: s(34), height: s(34) }} />
            </Pressable>
          </View>
        </View>

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: tabHeight + tabBottom + s(CONTENT_GAP) }}>
          <View style={[styles.tabs, { marginTop: s(10), marginHorizontal: s(16) }]}>
            {MATCH_TABS.map((item) => (
              <MatchTab
                key={item.id}
                label={`${t(TAB_KEY[item.id])} ${counts[item.id]}`}
                active={tab === item.id}
                fontSize={s(13)}
                lineHeight={s(18)}
                pad={s(8)}
                onPress={() => setTab(item.id)}
              />
            ))}
          </View>

          <View style={{ marginTop: s(14), paddingHorizontal: s(16), flexDirection: 'row', gap: s(8) }}>
            <Chip scale={scale} label={sortLabel} active chevron onPress={() => setOpenSheet('sort')} />
            <View ref={filtersRef} collapsable={false}>
              <Chip scale={scale} label={t('matches.filters')} badge={filterCount(filters)} filter onPress={() => setOpenSheet('filters')} />
            </View>
            <Chip
              scale={scale}
              label={t('common.preOwned')}
              active={preOwnedOnly}
              onPress={() =>
                setFilters((current) => ({
                  ...current,
                  conditions: preOwnedOnly ? ['new', 'preOwned'] : ['preOwned'],
                }))
              }
            />
          </View>

          {pro && visible.length > 0 ? (
            <ProCompareBanner scale={scale} productId={bestPriced(visible).id} />
          ) : tab === 'exact' && visible.length > 0 ? (
            <BestPriceBanner scale={scale} productId={bestPriced(visible).id} />
          ) : null}
          {tab === 'dupe' && visible.length > 0 && !pro ? <DupeBanner scale={scale} /> : null}

          {visible.length === 0 ? (
            <Text style={[styles.empty, { fontSize: s(14), lineHeight: s(20), marginTop: s(28) }]}>
              {t('matches.empty')}
            </Text>
          ) : tab === 'all' || tab === 'similar' ? (
            (tab === 'similar' ? SECTIONS.filter((section) => section.kind === 'close' || section.kind === 'similar') : SECTIONS)
              .map((section) => ({ ...section, items: visible.filter((item) => item.kind === section.kind) }))
              .filter((section) => section.items.length > 0)
              .map((section, index) => (
                <View key={section.kind} style={{ marginTop: index === 0 ? s(22) : s(40) }}>
                  <Text style={[styles.section, { fontSize: s(16), lineHeight: s(20), marginHorizontal: s(21), marginBottom: s(12) }]}>
                    {t(SECTION_KEY[section.kind])}
                  </Text>
                  <CardGrid items={section.items} width={cardWidth} gap={gap} scale={scale} saved={saved} onToggle={onHeart} />
                </View>
              ))
          ) : (
            <View style={{ marginTop: s(16) }}>
              <CardGrid items={visible} width={cardWidth} gap={gap} scale={scale} saved={saved} onToggle={onHeart} />
            </View>
          )}

          {pro && visible.length > 0 ? (
            <WatchCard scale={scale} itemId={bestPriced(visible).id} onEnabled={() => setAlertToast((value) => value + 1)} />
          ) : null}
          {pro ? null : <ProCard scale={scale} />}
        </ScrollView>
        <HomeTabBar scale={scale} bottom={tabBottom} active="scan" />
        {showFiltersTour ? (
          <CoachMark
            scale={scale}
            rect={filtersRect}
            radius={16}
            pad={4}
            frameLeft={frameLeft}
            frameWidth={column}
            avoidBottom={tabHeight + tabBottom}
            step={intro.step}
            title={t('coach.filtersTitle')}
            body={t('coach.filtersBody')}
            action={t('coach.gotIt')}
            arrow="up"
            onNext={() => {
              nextTour();
              goBack('/home');
            }}
            onSkip={() => {
              skipTour();
              goBack('/home');
            }}
          />
        ) : null}
        {alertToast > 0 ? (
          <SaveToast
            key={alertToast}
            message={t('product.alertOn')}
            top={Math.max(insets.top + s(8), s(12))}
            scale={scale}
            onDismiss={() => setAlertToast(0)}
          />
        ) : null}
        {toast ? (
          <SaveToast
            message={t('matches.savedTo', { name: toast.name })}
            top={Math.max(insets.top + s(8), s(12))}
            scale={scale}
            onDismiss={() => setToast(null)}
            onView={() => {
              const id = toast.id;
              setToast(null);
              router.push({ pathname: '/collections', params: { id } });
            }}
          />
        ) : null}
      </View>
      <SortSheet
        visible={openSheet === 'sort'}
        width={column}
        scale={scale}
        bottom={insets.bottom}
        initial={sort}
        onClose={() => setOpenSheet(null)}
        onApply={(next) => {
          setSort(next);
          setOpenSheet(null);
        }}
      />
      <FiltersSheet
        visible={openSheet === 'filters'}
        width={column}
        scale={scale}
        bottom={insets.bottom}
        initial={filters}
        onClose={() => setOpenSheet(null)}
        onApply={(next) => {
          setFilters(next);
          setOpenSheet(null);
        }}
      />
      <SaveCollectionSheet
        visible={savingId !== null}
        productId={savingId}
        scale={scale}
        width={column}
        bottom={Math.max(s(16), insets.bottom)}
        onClose={() => setSavingId(null)}
        onSaved={(result) => setToast(result)}
      />
      <UnsaveSheet
        visible={unsaveId != null}
        scale={scale}
        width={column}
        bottom={Math.max(s(16), insets.bottom)}
        onCancel={() => setUnsaveId(null)}
        onConfirm={() => {
          if (unsaveId) unsaveItem(unsaveId);
          setUnsaveId(null);
        }}
      />
    </View>
  );
}

function CardGrid({
  items,
  width,
  gap,
  scale,
  saved,
  onToggle,
}: {
  items: MatchItem[];
  width: number;
  gap: number;
  scale: number;
  saved: Record<string, boolean>;
  onToggle: (id: string) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, paddingHorizontal: scale * 21 }}>
      {items.map((item) => (
        <ProductCard
          key={item.id}
          item={item}
          width={width}
          scale={scale}
          saved={Boolean(saved[item.id])}
          onToggle={() => onToggle(item.id)}
        />
      ))}
    </View>
  );
}

function ProductCard({
  item,
  width,
  scale,
  saved,
  onToggle,
}: {
  item: MatchItem;
  width: number;
  scale: number;
  saved: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const badgeHeight = s(20);
  return (
    <View style={[{ width, borderRadius: s(30), backgroundColor: palette.white }, cardShadow]}>
      <View pointerEvents="none" style={{ borderRadius: s(30), overflow: 'hidden', padding: s(6.5), paddingBottom: s(12) }}>
        <View style={{ height: s(132), borderRadius: s(22), backgroundColor: PHOTO, overflow: 'hidden' }}>
          {item.imageUrl ? <Image source={{ uri: item.imageUrl }} contentFit="cover" style={StyleSheet.absoluteFill} /> : null}
          <MatchPill kind={item.kind} height={badgeHeight} style={{ position: 'absolute', top: s(8), left: s(8) }} />
          {item.preOwned ? (
            <MatchPill kind="preOwned" height={s(20)} style={{ position: 'absolute', top: s(32), left: s(8) }} />
          ) : null}
        </View>
        <View style={{ paddingHorizontal: s(8) }}>
          <Text style={[styles.store, { fontSize: s(12), lineHeight: s(16), marginTop: s(8) }]} numberOfLines={1}>
            {item.store}
          </Text>
          <Text style={[styles.product, { fontSize: s(13), lineHeight: s(17), marginTop: s(2) }]} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={[styles.product, { fontSize: s(13), lineHeight: s(17), marginTop: s(2) }]}>{priceLine(item)}</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.name} at ${item.store}`}
        onPress={() => router.push({ pathname: '/product', params: { id: item.id } })}
        style={StyleSheet.absoluteFill}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={saved ? t('common.unsave') : t('matches.save')}
        hitSlop={8}
        onPress={onToggle}
        style={{ position: 'absolute', top: s(14), right: s(14), width: s(22), height: s(22), alignItems: 'center', justifyContent: 'center' }}>
        <Heart filled={saved} size={s(20)} />
      </Pressable>
    </View>
  );
}

function bestPriced(items: MatchItem[]) {
  const fresh = items.filter((item) => !item.preOwned);
  const pool = fresh.length > 0 ? fresh : items;
  return [...pool].sort((a, b) => a.price - b.price || a.rank - b.rank)[0];
}

function BestPriceBanner({ scale, productId }: { scale: number; productId: string }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const live = getShopProduct(productId);
  const offers = live ? productDetail(productId).offers : [];
  const lowest = offers[0];
  const next = offers[1];
  const price = lowest ? formatPrice(lowest.price) : formatPrice(148);
  const store = lowest?.store ?? 'Vela';
  const otherPrice = next ? formatPrice(next.price) : formatPrice(171);
  const otherStore = next?.store ?? 'Maisen Arlo';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('matches.bestPriceAt', { store })}
      onPress={() => router.push({ pathname: '/product', params: { id: productId } })}
      style={({ pressed }) => [
        styles.banner,
        { marginTop: s(14), marginHorizontal: s(21), borderRadius: s(16), paddingVertical: s(12), paddingHorizontal: s(14) },
        pressed && styles.pressed,
      ]}>
      <Image source={require('@/assets/images/matches/tag.png')} contentFit="contain" style={{ width: s(28), height: s(28) }} />
      <View style={{ flex: 1, marginLeft: s(10) }}>
        <Text style={[styles.bannerTitle, { fontSize: s(13), lineHeight: s(17) }]}>
          {t('matches.bestPrice', { price, store })}
        </Text>
        <Text style={[styles.bannerSub, { fontSize: s(12), lineHeight: s(16), marginTop: s(2) }]}>
          {t('matches.sameTop', { price: otherPrice, store: otherStore })}
        </Text>
      </View>
      <ChevronIcon height={s(14)} color={palette.text} />
    </Pressable>
  );
}

function ProCompareBanner({ scale, productId }: { scale: number; productId: string }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const offers = productDetail(productId).offers.slice(0, 7);
  const lowest = offers[0];
  const average = offers.reduce((sum, offer) => sum + offer.price, 0) / Math.max(offers.length, 1);
  const below = Math.max(1, Math.round(average - (lowest?.price ?? 0)));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('matches.bestOf', { count: offers.length, price: formatPrice(lowest?.price ?? 0), store: lowest?.store ?? '' })}
      onPress={() => router.push({ pathname: '/product', params: { id: productId } })}
      style={({ pressed }) => [
        styles.banner,
        { marginTop: s(14), marginHorizontal: s(21), borderRadius: s(16), paddingVertical: s(12), paddingHorizontal: s(14) },
        pressed && styles.pressed,
      ]}>
      <Image source={require('@/assets/images/matches/tag.png')} contentFit="contain" style={{ width: s(28), height: s(28) }} />
      <View style={{ flex: 1, marginLeft: s(10) }}>
        <Text style={[styles.bannerTitle, { fontSize: s(13), lineHeight: s(17) }]}>
          {t('matches.bestOf', { count: offers.length, price: formatPrice(lowest?.price ?? 0), store: lowest?.store ?? '' })}
        </Text>
        <Text style={[styles.bannerSub, { fontSize: s(12), lineHeight: s(16), marginTop: s(2) }]}>
          {t('matches.belowAvg', { price: formatPrice(below) })}
        </Text>
      </View>
      <ChevronIcon height={s(14)} color={palette.text} />
    </Pressable>
  );
}

function WatchCard({ scale, itemId, onEnabled }: { scale: number; itemId: string; onEnabled: () => void }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const on = useAlertOn(itemId);
  return (
    <View
      style={{
        marginTop: s(22),
        marginHorizontal: s(21),
        borderRadius: s(22),
        backgroundColor: INK,
        paddingVertical: s(12),
        paddingLeft: s(16),
        paddingRight: s(12),
        flexDirection: 'row',
        alignItems: 'center',
      }}>
      <Image source={require('@/assets/images/matches/bolt.png')} contentFit="contain" style={{ width: s(16), height: s(20) }} />
      <View style={{ flex: 1, marginLeft: s(10), marginRight: s(10) }}>
        <Text style={{ fontFamily: sf.semibold, fontWeight: '400', fontSize: s(14), lineHeight: s(18), color: palette.white }}>{t('matches.watchItem')}</Text>
        <Text style={{ fontFamily: sf.regular, fontWeight: '400', fontSize: s(12), lineHeight: s(16), color: '#D0D0D0', marginTop: s(2) }}>{t('matches.watchBody')}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        onPress={() => {
          const next = !on;
          toggleItemAlert(itemId);
          if (next) onEnabled();
        }}
        style={({ pressed }) => [
          {
            height: s(36),
            paddingHorizontal: s(14),
            borderRadius: s(18),
            backgroundColor: palette.white,
            alignItems: 'center',
            justifyContent: 'center',
          },
          pressed && styles.pressed,
        ]}>
        <Text style={{ fontFamily: sf.semibold, fontWeight: '400', fontSize: s(13), color: palette.text }}>{on ? t('matches.alertSet') : t('matches.setAlert')}</Text>
      </Pressable>
    </View>
  );
}

function DupeBanner({ scale }: { scale: number }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <View style={[styles.banner, { marginTop: s(14), marginHorizontal: s(21), borderRadius: s(16), paddingVertical: s(14), paddingHorizontal: s(16) }]}>
      <Text style={[styles.bannerSub, { fontSize: s(13), lineHeight: s(18), flex: 1 }]}>
        {t('matches.dupeBanner')}
      </Text>
    </View>
  );
}

function ProCard({ scale }: { scale: number }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <View style={{ marginTop: s(22), marginHorizontal: s(21), borderRadius: s(30), backgroundColor: INK, padding: s(16) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(8) }}>
        <Image source={require('@/assets/images/matches/bolt.png')} contentFit="contain" style={{ width: s(14), height: s(20) }} />
        <Text style={[styles.proTitle, { fontSize: s(16), lineHeight: s(20) }]}>{t('matches.alerts')}</Text>
      </View>
      <Text style={[styles.proBody, { fontSize: s(12), lineHeight: s(16), marginTop: s(8) }]}>
        {t('matches.alertsBody')}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('matches.seePro')}
        onPress={() => router.push('/paywall')}
        style={({ pressed }) => [
          styles.proButton,
          { height: s(48), borderRadius: s(24), marginTop: s(16) },
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.proButtonLabel, { fontSize: s(16), lineHeight: s(20) }]}>{t('matches.seePro')}</Text>
      </Pressable>
    </View>
  );
}

function MatchTab({
  label,
  active,
  fontSize,
  lineHeight,
  pad,
  onPress,
}: {
  label: string;
  active: boolean;
  fontSize: number;
  lineHeight: number;
  pad: number;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={styles.tab}>
      <Text style={[styles.tabLabel, { fontSize, lineHeight, color: active ? palette.text : MUTED, paddingBottom: pad }]}>{label}</Text>
      {active ? <View style={styles.tabLine} /> : null}
    </Pressable>
  );
}

function Chip({
  scale,
  label,
  active,
  chevron,
  badge,
  filter,
  onPress,
}: {
  scale: number;
  label: string;
  active?: boolean;
  chevron?: boolean;
  badge?: number;
  filter?: boolean;
  onPress?: () => void;
}) {
  const s = (value: number) => value * scale;
  const Comp = onPress ? Pressable : View;
  return (
    <Comp
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={{
        flex: 1,
        height: s(32),
        paddingHorizontal: s(8),
        borderRadius: s(16),
        backgroundColor: active ? INK : palette.white,
        borderWidth: active ? 0 : 1,
        borderColor: '#828282',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: s(6),
      }}>
      {filter ? (
        <Image
          source={require('@/assets/images/matches/filter.png')}
          contentFit="contain"
          style={{ width: s(14), height: s(13) }}
        />
      ) : null}
      <Text style={[{ fontFamily: sf.medium, fontWeight: '400', fontSize: s(13), color: active ? palette.white : palette.text }, androidPillText]}>
        {label}
      </Text>
      {badge != null ? (
        <View style={{ minWidth: s(16), height: s(16), borderRadius: s(8), backgroundColor: INK, alignItems: 'center', justifyContent: 'center', paddingHorizontal: s(4) }}>
          <Text
            style={{
              fontFamily: sf.medium,
              fontWeight: '400',
              fontSize: s(10),
              color: palette.white,
              textAlign: 'center',
              ...(Platform.OS === 'android' ? { includeFontPadding: false, textAlignVertical: 'center' as const } : null),
            }}>
            {badge}
          </Text>
        </View>
      ) : null}
      {chevron ? <ChevronIcon height={s(11)} color={active ? palette.white : palette.text} down /> : null}
    </Comp>
  );
}

function ChevronIcon({ height, color, down }: { height: number; color: string; down?: boolean }) {
  const width = height * (41 / 66);
  return (
    <Image
      source={require('@/assets/images/matches/chevron.png')}
      contentFit="contain"
      tintColor={color}
      style={{
        width,
        height,
        transform: down ? [{ rotate: '90deg' }] : undefined,
      }}
    />
  );
}

function Heart({ filled, size }: { filled: boolean; size: number }) {
  return (
    <Image
      source={filled ? require('@/assets/images/matches/heart-filled.png') : require('@/assets/images/matches/heart.png')}
      contentFit="contain"
      style={{ width: size, height: size }}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  headerTitle: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(18,18,18,0.08)',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
  },
  tabLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2,
    backgroundColor: palette.text,
  },
  tabLabel: {
    fontFamily: sf.medium,
    fontWeight: '400',
  },
  section: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  store: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  product: {
    fontFamily: sf.medium,
    color: palette.text,
    fontWeight: '400',
  },
  banner: {
    backgroundColor: BANNER,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerTitle: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  bannerSub: {
    fontFamily: sf.regular,
    color: palette.text,
    fontWeight: '400',
  },
  proTitle: {
    flex: 1,
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  proBody: {
    fontFamily: sf.regular,
    color: '#D9D9D9',
    fontWeight: '400',
  },
  proButton: {
    backgroundColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proButtonLabel: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  empty: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.86,
  },
});
