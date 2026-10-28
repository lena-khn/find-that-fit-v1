import { Image, type ImageSource } from '@/components/sharp-image';
import { router, useFocusEffect } from 'expo-router';
import { type ReactNode, type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DefaultAvatar } from '@/components/default-avatar';
import { CoachMark, type TourRect } from '@/components/coach-mark';
import { FreeLimitSheet } from '@/components/free-limit-sheet';
import { HeroCarousel } from '@/components/home/hero-carousel';
import { HomeTabBar } from '@/components/home/tab-bar';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { PHONE_FRAME_WIDTH } from '@/hooks/use-phone-frame';
import { androidPillText } from '@/lib/pill-text';
import { presentPhotoLibrary, setSearchPhoto } from '@/lib/search-photo';
import i18n from '@/i18n';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { nextTour, skipTour, useIntro } from '@/lib/intro';
import { useProfile } from '@/lib/profile';
import { consumeSearchLimit } from '@/lib/search-limit';
import { canSearch, takeSearch, useSearchQuota } from '@/lib/search-quota';
import { useRecentSearches, type RecentSearch } from '@/lib/recent-searches';

const GOLD = '#FFBB00';
const CARD = '#2A2A2A';
const CREAM = '#F7F6F3';
const SUB = '#D9D9D9';
const HAIRLINE = 'rgba(148,148,148,0.5)';
const DASH = '#DCDBD9';
const PRICE_WAS = '#A8A8A8';
const PRICE_OFF = '#7A9E7E';
const DOT = '#D64545';
const MUTED = '#B5B5B5';
const MUTED_SOFT = '#C4C4C4';

const RECENT = [
  {
    image: require('@/assets/images/home/recent-y2k.png'),
    title: 'Y2K grunge layered outfits.',
    count: 5,
    meta: 'home.itemsToday',
  },
  {
    image: require('@/assets/images/home/recent-batwing.png'),
    title: 'Cropped Batwing Top.',
    count: 1,
    meta: 'home.itemToday',
  },
  {
    image: require('@/assets/images/home/recent-heels.png'),
    title: 'Patent Strappy heels',
    count: 1,
    meta: 'home.itemYesterday',
  },
  {
    image: require('@/assets/images/home/trend-cherry.png'),
    title: 'Cherry reds tailoring.',
    count: 3,
    meta: 'home.itemsYesterday',
  },
  {
    image: require('@/assets/images/home/trend-animal.png'),
    title: 'Animal print set.',
    count: 2,
    meta: 'home.itemsWeek',
  },
] as const;

const TRENDING = [
  { image: require('@/assets/images/home/trend-soft.png'), label: 'home.trendSoft' },
  { image: require('@/assets/images/home/trend-quiet.png'), label: 'home.trendQuiet' },
  { image: require('@/assets/images/home/trend-cherry.png'), label: 'home.trendCherry' },
  { image: require('@/assets/images/home/trend-animal.png'), label: 'home.trendAnimal' },
] as const;

export function greetingFor(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return i18n.t('greet.morning');
  if (hour >= 12 && hour < 18) return i18n.t('greet.evening');
  return i18n.t('greet.night');
}

export function HomeView({
  scale,
  topInset,
  bottomInset,
  name,
  avatarIndex,
  avatarUri,
  filled,
  hasUnread,
  onTogglePreview,
}: {
  scale: number;
  topInset: number;
  bottomInset: number;
  name: string;
  avatarIndex: number;
  avatarUri?: string | null;
  filled: boolean;
  hasUnread: boolean;
  onTogglePreview: () => void;
}) {
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const intro = useIntro();
  const firstRun = intro.account && !intro.searched && !filled;
  const touring = intro.account && !intro.done && intro.step < 4;
  const scrollRef = useRef<ScrollView>(null);
  const searchRef = useRef<View>(null);
  const recentRef = useRef<View>(null);
  const dropsRef = useRef<View>(null);
  const tabRef = useRef<View>(null);
  const spots = useRef([0, 0, 0, 0]);
  const [rect, setRect] = useState<TourRect | null>(null);
  const column = scale * PHONE_FRAME_WIDTH;
  const frameLeft = Math.max(0, (window.width - column) / 2);
  const s = (value: number) => value * scale;
  const tabHeight = s(61);
  const tabBottom = pinnedBottom(scale, bottomInset);
  const contentBottom = tabHeight + tabBottom + s(CONTENT_GAP);
  const plan = useProfile().plan;
  const [limitOpen, setLimitOpen] = useState(false);
  useFocusEffect(
    useCallback(() => {
      if (consumeSearchLimit()) setLimitOpen(true);
    }, []),
  );
  const begin = (go: () => void, consume: boolean) => {
    const allowed = consume ? takeSearch(plan) : canSearch(plan);
    if (!allowed) {
      setLimitOpen(true);
      return;
    }
    go();
  };

  const measure = useCallback(() => {
    if (!touring) return;
    if (intro.step === 2) {
      tabRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) setRect({ x, y, width, height });
      });
      return;
    }
    const target = intro.step === 0 ? searchRef : intro.step === 1 ? recentRef : dropsRef;
    target.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) setRect({ x, y, width, height });
    });
  }, [intro.step, touring]);

  useEffect(() => {
    if (!intro.done || !intro.account || intro.searched) return;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [intro.account, intro.done, intro.searched]);

  useEffect(() => {
    if (!touring) return;
    if (intro.step === 0) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    } else if (intro.step === 1 || intro.step === 3) {
      const lift = intro.step === 3 ? window.height * 0.52 : 72 * scale;
      scrollRef.current?.scrollTo({ y: Math.max(0, spots.current[intro.step] - lift), animated: false });
    }
    const timer = setTimeout(measure, 120);
    return () => clearTimeout(timer);
  }, [intro.step, measure, scale, touring, window.height]);

  const tour = [
    { title: t('coach.startTitle'), body: t('coach.startBody'), arrow: 'up' as const, radius: 50, pad: 6 },
    { title: t('coach.recentTitle'), body: t('coach.recentBody'), arrow: 'up' as const, radius: 22, pad: 0 },
    { title: t('coach.saveTitle'), body: t('coach.saveBody'), arrow: 'down' as const, radius: 25, pad: 0 },
    { title: t('coach.dropsTitle'), body: t('coach.dropsBody'), arrow: 'up' as const, radius: 18, pad: 0 },
  ][intro.step];

  const advance = () => {
    if (intro.step === 3) {
      nextTour();
      router.push('/results');
      return;
    }
    nextTour();
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        ref={scrollRef}
        scrollEnabled={!touring}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: Math.max(s(32), topInset + s(8)),
          paddingBottom: contentBottom,
        }}>
        <Header
          scale={scale}
          name={name}
          avatarIndex={avatarIndex}
          avatarUri={avatarUri}
          pro={plan !== 'Free'}
          hasUnread={hasUnread}
          onTogglePreview={onTogglePreview}
        />
        {plan === 'Free' ? <SearchBanner scale={scale} /> : null}
        <View
          collapsable={false}
          onLayout={(event) => {
            spots.current[0] = event.nativeEvent.layout.y;
          }}>
          <SearchCard
            scale={scale}
            anchorRef={searchRef}
            first={firstRun}
            onUpload={() => begin(() => void presentPhotoLibrary(), false)}
            onCamera={() => begin(() => router.push('/scan'), false)}
          />
        </View>
        {firstRun ? (
          <>
            <HowItWorks scale={scale} />
            <TryPhoto scale={scale} onPress={() => begin(() => router.push({ pathname: '/analyzing', params: { demo: '1' } }), false)} />
          </>
        ) : null}
        <View
          collapsable={false}
          onLayout={(event) => {
            spots.current[1] = event.nativeEvent.layout.y;
          }}>
          <RecentSearches scale={scale} filled={!firstRun} contentRef={recentRef} />
        </View>
        <View
          collapsable={false}
          onLayout={(event) => {
            spots.current[3] = event.nativeEvent.layout.y;
          }}>
          <PriceDrops scale={scale} contentRef={dropsRef} />
        </View>
        <TrendingLooks
          scale={scale}
          onLook={(label) => begin(() => router.push({ pathname: '/analyzing', params: { look: label } }), true)}
        />
      </ScrollView>
      <HomeTabBar scale={scale} bottom={tabBottom} active="home" anchorRef={tabRef} />
      <FreeLimitSheet
        visible={limitOpen}
        scale={scale}
        width={scale * PHONE_FRAME_WIDTH}
        bottom={tabBottom}
        onPlans={() => {
          setLimitOpen(false);
          router.push('/paywall');
        }}
        onWait={() => setLimitOpen(false)}
      />
      {touring && tour ? (
        <CoachMark
          scale={scale}
          rect={rect}
          radius={tour.radius}
          pad={tour.pad}
          frameLeft={frameLeft}
          frameWidth={column}
          avoidBottom={tabHeight + tabBottom}
          step={intro.step}
          title={'title' in tour ? tour.title : undefined}
          body={'body' in tour ? tour.body : undefined}
          action={t('coach.next')}
          arrow={tour.arrow}
          onNext={advance}
          onSkip={skipTour}
        />
      ) : null}
    </View>
  );
}

function Header({
  scale,
  name,
  avatarIndex,
  avatarUri,
  pro,
  hasUnread,
  onTogglePreview,
}: {
  scale: number;
  name: string;
  avatarIndex: number;
  avatarUri?: string | null;
  pro?: boolean;
  hasUnread: boolean;
  onTogglePreview: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <View style={[styles.header, { paddingHorizontal: s(20) }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t('home.profile')}
        onPress={() => router.push('/profile')}
        onLongPress={onTogglePreview}
        delayLongPress={350}
        style={styles.identity}>
        <DefaultAvatar index={avatarIndex} uri={avatarUri} size={s(46)} ring={pro} />
        <View style={{ marginLeft: s(10), flexShrink: 1 }}>
          <View style={styles.hiRow}>
            <Text style={[styles.hi, { fontSize: s(13), lineHeight: s(18) }]} numberOfLines={1}>
              {name ? t('greet.hiName', { name }) : t('greet.hi')}
            </Text>
            <Image
              source={require('@/assets/images/home/wave.png')}
              contentFit="contain"
              accessible={false}
              style={{ width: s(16), height: s(16), marginLeft: s(4) }}
            />
          </View>
          <Text style={[styles.greeting, { fontSize: s(16), lineHeight: s(20), marginTop: s(1) }]} numberOfLines={1}>
            {greetingFor()}
          </Text>
        </View>
      </Pressable>
      <View style={[styles.headerActions, { gap: s(14) }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('home.history')} hitSlop={8} onPress={() => router.push('/history')}>
          <Image
            source={require('@/assets/images/home/history.png')}
            contentFit="contain"
            style={{ width: s(26), height: s(26) }}
          />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('home.notifications')} hitSlop={8} onPress={() => router.push('/notifications')}>
          <Image
            source={require('@/assets/images/home/bell.png')}
            contentFit="contain"
            style={{ width: s(26), height: s(26) }}
          />
          {hasUnread ? (
            <View
              style={{
                position: 'absolute',
                top: s(1),
                right: s(1),
                width: s(7),
                height: s(7),
                borderRadius: s(4),
                backgroundColor: DOT,
              }}
            />
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}

function SearchBanner({ scale }: { scale: number }) {
  const { t } = useTranslation();
  const { left, total } = useSearchQuota();
  const s = (value: number) => value * scale;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/paywall')}
      style={({ pressed }) => [
        styles.banner,
        bannerFill,
        {
          marginTop: s(44),
          marginHorizontal: s(20),
          height: s(59),
          borderRadius: s(30),
          paddingLeft: s(7),
          paddingRight: s(16),
        },
        pressed && styles.pressed,
      ]}>
      <View
        style={{
          width: s(45),
          height: s(45),
          borderRadius: s(23),
          backgroundColor: CARD,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Image
          source={require('@/assets/images/home/bolt.png')}
          contentFit="contain"
          accessible={false}
          style={{ width: s(16), height: s(22) }}
        />
      </View>
      <View style={{ flex: 1, marginLeft: s(12) }}>
        <Text style={[styles.bannerCount, { fontSize: s(13), lineHeight: s(16) }]} numberOfLines={1}>
          {t('home.searchesLeft', { left, total })}
        </Text>
        <Text
          style={[
            styles.goPro,
            {
              fontSize: s(14),
              lineHeight: s(18),
              marginTop: s(1),
              borderBottomWidth: Math.max(1, s(2)),
            },
          ]}>
          {t('home.goPro')}
        </Text>
      </View>
      <Image
        source={require('@/assets/images/home/chevron.png')}
        contentFit="contain"
        accessible={false}
        style={{ width: s(8), height: s(14) }}
      />
    </Pressable>
  );
}

function HeroCollage({ scale }: { scale: number }) {
  const s = (value: number) => value * scale;
  return <HeroCarousel width={s(308)} height={s(126)} style={{ marginTop: s(28) }} />;
}

function SearchCard({
  scale,
  anchorRef,
  first = false,
  onUpload,
  onCamera,
}: {
  scale: number;
  anchorRef?: RefObject<View | null>;
  first?: boolean;
  onUpload: () => void;
  onCamera: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <View
      ref={anchorRef}
      collapsable={false}
      style={[
        styles.searchCard,
        {
          marginTop: s(22),
          marginHorizontal: s(10),
          height: s(350),
          borderRadius: s(50),
          paddingHorizontal: s(16),
          paddingBottom: s(18),
        },
      ]}>
      <View style={styles.heroBody}>
        <HeroCollage scale={scale} />
        <Text style={[styles.heroTitle, { fontSize: s(27), lineHeight: s(32), marginTop: s(0) }]}>
          {first ? t('home.firstTitle') : t('home.caughtEye')}
        </Text>
        <Text style={[styles.heroAction, { fontSize: s(16), lineHeight: s(20), marginTop: s(20) }]}>{t('home.searchOutfit')}</Text>
        <Text style={[styles.heroSub, { fontSize: s(12), lineHeight: s(16), marginTop: s(6), paddingHorizontal: s(12) }]}>
          {t('home.searchOutfitSub')}
        </Text>
      </View>
      <View style={[styles.heroButtons, { marginTop: s(16), marginHorizontal: s(16), gap: s(12) }]}>
        <Pressable
          accessibilityRole="button"
          onPress={onUpload}
          style={({ pressed }) => [
            styles.uploadButton,
            { height: s(50), borderRadius: s(25), gap: s(8) },
            pressed && styles.pressed,
          ]}>
          <Image
            source={require('@/assets/images/home/upload.png')}
            contentFit="contain"
            accessible={false}
            style={{ width: s(24), height: s(24) }}
          />
          <Text style={[styles.uploadLabel, { fontSize: s(16) }]}>{t('common.upload')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onCamera}
          style={({ pressed }) => [
            styles.cameraButton,
            { height: s(50), borderRadius: s(25), gap: s(8) },
            pressed && styles.pressed,
          ]}>
          <Image
            source={require('@/assets/images/home/camera.png')}
            contentFit="contain"
            accessible={false}
            tintColor={CREAM}
            style={{ width: s(24), height: s(24) }}
          />
          <Text style={[styles.cameraLabel, { fontSize: s(16) }]}>{t('common.camera')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const RECENT_KIND = {
  upload: require('@/assets/images/home/recent-y2k.png'),
  soft: require('@/assets/images/home/trend-soft.png'),
  quiet: require('@/assets/images/home/trend-quiet.png'),
  cherry: require('@/assets/images/home/trend-cherry.png'),
  animal: require('@/assets/images/home/trend-animal.png'),
  outfit: require('@/assets/images/home/recent-y2k.png'),
} as const;

function searchImage(item: RecentSearch): ImageSource {
  if (item.photoUri) return { uri: item.photoUri };
  return RECENT_KIND[item.kind];
}

function RecentSearches({ scale, filled, contentRef }: { scale: number; filled: boolean; contentRef?: RefObject<View | null> }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const mine = useRecentSearches();
  const showSlide = mine.length > 0 || filled;
  return (
    <View style={{ marginTop: s(30) }}>
      <SectionTitle
        scale={scale}
        title={t('home.recent')}
        action={showSlide ? t('home.seeAll') : undefined}
        onAction={() => router.push('/history')}
      />
      {showSlide ? (
        <ScrollView
          ref={contentRef as RefObject<ScrollView | null>}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: s(20), gap: s(10), paddingTop: s(12) }}>
          {mine.length > 0
            ? mine.map((item) => (
                <RecentCard
                  key={item.id}
                  scale={scale}
                  image={searchImage(item)}
                  title={item.title}
                  meta={t(item.count === 1 ? 'home.itemToday' : 'home.itemsToday', { count: item.count })}
                  onPress={() => {
                    if (item.photoUri) setSearchPhoto(item.photoUri);
                    router.push({ pathname: '/results', params: { name: item.title } });
                  }}
                />
              ))
            : RECENT.map((item) => (
                <RecentCard
                  key={item.title}
                  scale={scale}
                  image={item.image}
                  title={item.title}
                  meta={t(item.meta, { count: item.count })}
                  onPress={() => router.push({ pathname: '/results', params: { name: item.title } })}
                />
              ))}
        </ScrollView>
      ) : (
        <View
          ref={contentRef}
          collapsable={false}
          style={[
            styles.emptyBox,
            {
              marginTop: s(12),
              marginHorizontal: s(20),
              minHeight: s(168),
              borderRadius: s(22),
              paddingHorizontal: s(24),
              paddingVertical: s(22),
            },
          ]}>
          <Image
            source={require('@/assets/images/home/history-mark.png')}
            contentFit="contain"
            accessible={false}
            style={{ width: s(32), height: s(32) }}
          />
          <Text style={[styles.emptyTitle, { fontSize: s(14), lineHeight: s(18), marginTop: s(10) }]}>
            {t('home.noSearches')}
          </Text>
          <Text style={[styles.emptyBody, { fontSize: s(12), lineHeight: s(16), marginTop: s(4) }]}>
            {t('home.noSearchesBody')}
          </Text>
        </View>
      )}
    </View>
  );
}

function RecentCard({
  scale,
  image,
  title,
  meta,
  onPress,
}: {
  scale: number;
  image: ImageSource;
  title: string;
  meta: string;
  onPress: () => void;
}) {
  const s = (value: number) => value * scale;
  const width = s(139);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={{ width }}>
      <View
        style={{
          width,
          height: s(154),
          borderRadius: s(30),
          borderWidth: 1,
          borderColor: HAIRLINE,
          overflow: 'hidden',
          backgroundColor: palette.white,
        }}>
        <Image source={image} contentFit="cover" accessible={false} style={StyleSheet.absoluteFill} />
      </View>
      <Text
        style={[styles.recentTitle, { fontSize: s(12), lineHeight: s(16), marginTop: s(8), textAlign: 'center' }]}
        numberOfLines={2}>
        {title}
      </Text>
      <Text
        style={[styles.recentMeta, { fontSize: s(10), lineHeight: s(14), marginTop: s(2), textAlign: 'center' }]}
        numberOfLines={2}>
        {meta}
      </Text>
    </Pressable>
  );
}

const PRO_DROPS = [
  { id: 'exact-1', store: 'Maison Arto', name: 'Single-breasted wool blazer', now: '$136', was: '$160' },
  { id: 'close-1', store: 'Maison Arto', name: 'Single-breasted wool blazer', now: '$136', was: '$160' },
] as const;

function PriceDrops({ scale, contentRef }: { scale: number; contentRef?: RefObject<View | null> }) {
  const { t } = useTranslation();
  const pro = useProfile().plan !== 'Free';
  const s = (value: number) => value * scale;
  const [primed, setPrimed] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;

  const onPress = () => {
    if (!primed) {
      setPrimed(true);
      Animated.sequence([
        Animated.timing(shake, { toValue: 7, duration: 55, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -7, duration: 55, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 5, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -4, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 45, useNativeDriver: true }),
      ]).start();
      return;
    }
    router.push('/paywall');
  };

  return (
    <View style={{ marginTop: s(30) }}>
      <SectionTitle scale={scale} title={t('home.priceDrops')} trailing={pro ? undefined : <ProBadge scale={scale} shake={shake} />} />
      <View ref={contentRef} collapsable={false} style={{ marginTop: s(12), marginHorizontal: s(20), gap: pro ? s(10) : 0 }}>
      {pro ? (
        PRO_DROPS.map((drop) => (
          <Pressable
            key={drop.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/product', params: { id: drop.id } })}
            style={[styles.dropCard, { height: s(75), borderRadius: s(18), paddingHorizontal: s(12) }]}>
            <Image
              source={require('@/assets/images/home/drop-blazer.png')}
              contentFit="cover"
              accessible={false}
              style={{ width: s(48), height: s(48), borderRadius: s(12) }}
            />
            <View style={{ flex: 1, marginLeft: s(12) }}>
              <Text style={[styles.store, { fontSize: s(10), lineHeight: s(13) }]}>{drop.store}</Text>
              <Text style={[styles.product, { fontSize: s(12), lineHeight: s(16), marginTop: s(2) }]} numberOfLines={1}>
                {drop.name}
              </Text>
              <View style={[styles.priceRow, { marginTop: s(4), gap: s(6) }]}>
                <Text style={[styles.priceNow, { fontSize: s(12), lineHeight: s(16) }]}>{drop.now}</Text>
                <Text style={[styles.priceWas, { fontSize: s(12), lineHeight: s(16) }]}>{drop.was}</Text>
                <Text style={[styles.priceOff, { fontSize: s(12), lineHeight: s(16) }]}>{t('home.off')}</Text>
              </View>
            </View>
            <Image
              source={require('@/assets/images/home/chevron.png')}
              contentFit="contain"
              accessible={false}
              style={{ width: s(8), height: s(14), marginLeft: s(8) }}
            />
          </Pressable>
        ))
      ) : (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={[
          styles.dropCard,
          {
            height: s(75),
            borderRadius: s(18),
            paddingHorizontal: s(12),
          },
        ]}>
        <View
          accessible={false}
          style={{
            width: s(48),
            height: s(48),
            borderRadius: s(12),
            backgroundColor: '#B4B4B4',
          }}
        />
        <View style={{ flex: 1, marginLeft: s(12) }}>
          <Text style={[styles.store, { fontSize: s(10), lineHeight: s(13) }]}>Maison Arto</Text>
          <Text style={[styles.product, { fontSize: s(12), lineHeight: s(16), marginTop: s(2) }]} numberOfLines={1}>
            Single-breasted wool blazer
          </Text>
          <View style={[styles.priceRow, { marginTop: s(4), gap: s(6) }]}>
            <Text style={[styles.priceNow, { fontSize: s(12), lineHeight: s(16) }]}>$128</Text>
            <Text style={[styles.priceWas, { fontSize: s(12), lineHeight: s(16) }]}>$150</Text>
            <Text style={[styles.priceOff, { fontSize: s(12), lineHeight: s(16) }]}>{t('home.off')}</Text>
          </View>
        </View>
        <Image
          source={require('@/assets/images/home/chevron.png')}
          contentFit="contain"
          accessible={false}
          style={{ width: s(8), height: s(14), marginLeft: s(8) }}
        />
        <View pointerEvents="none" style={styles.dropVeil} />
      </Pressable>
      )}
      </View>
    </View>
  );
}

function ProBadge({ scale, shake }: { scale: number; shake: Animated.Value }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <Animated.View
      style={[
        styles.proBadge,
        {
          height: s(22),
          borderRadius: s(11),
          paddingHorizontal: s(8),
          transform: [{ translateX: shake }],
        },
      ]}>
      <Image
        source={require('@/assets/images/home/bolt.png')}
        contentFit="contain"
        accessible={false}
        style={{ position: 'absolute', left: s(8), width: s(8), height: s(12) }}
      />
      <Text
        numberOfLines={1}
        style={[
          styles.proLabel,
          {
            fontSize: s(11),
            textAlign: 'center',
            paddingHorizontal: s(12),
            ...androidPillText,
          },
        ]}>
        {t('common.pro')}
      </Text>
    </Animated.View>
  );
}

function TrendingLooks({ scale, onLook }: { scale: number; onLook: (label: string) => void }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const gap = s(22);
  return (
    <View style={{ marginTop: s(30), paddingHorizontal: s(20) }}>
      <SectionTitle
        scale={scale}
        title={t('home.trending')}
        action={t('common.seeMore')}
        onAction={() => router.push('/see-more')}
        inset={false}
      />
      <View style={[styles.trendGrid, { marginTop: s(12), gap }]}>
        {TRENDING.map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            accessibilityLabel={`${t('common.search')} ${t(item.label)}`}
            onPress={() => onLook(t(item.label))}
            style={{
              width: s(170),
              height: s(178),
              borderRadius: s(30),
              borderWidth: 1,
              borderColor: HAIRLINE,
              overflow: 'hidden',
              backgroundColor: palette.white,
            }}>
            <Image source={item.image} contentFit="cover" accessible={false} style={StyleSheet.absoluteFill} />
            <View
              style={{
                position: 'absolute',
                left: s(10),
                bottom: s(10),
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                alignSelf: 'flex-start',
                backgroundColor: CARD,
                borderRadius: s(12),
                paddingHorizontal: s(10),
                paddingVertical: s(4),
              }}>
              <Text
                numberOfLines={1}
                style={[styles.capsule, { fontSize: s(12), lineHeight: s(16), flexShrink: 0, textAlign: 'center' }, androidPillText]}>
                {t(item.label)}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function HowItWorks({ scale }: { scale: number }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const steps = [
    { n: '01', title: t('home.how1'), body: t('home.how1Body') },
    { n: '02', title: t('home.how2'), body: t('home.how2Body') },
    { n: '03', title: t('home.how3'), body: t('home.how3Body') },
  ];
  return (
    <View style={{ marginTop: s(28), paddingHorizontal: s(20) }}>
      <Text style={[styles.sectionLabel, { fontSize: s(16), lineHeight: s(20) }]}>{t('home.howTitle')}</Text>
      <View style={{ flexDirection: 'row', gap: s(10), marginTop: s(14) }}>
        {steps.map((step) => (
          <View
            key={step.n}
            style={{
              flex: 1,
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: HAIRLINE,
              borderRadius: s(22),
              paddingHorizontal: s(12),
              paddingTop: s(16),
              paddingBottom: s(16),
              minHeight: s(148),
            }}>
            <View
              style={{
                width: s(32),
                height: s(32),
                borderRadius: s(16),
                backgroundColor: '#ECECEA',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text style={{ fontFamily: sf.medium, fontWeight: '400', fontSize: s(12), color: palette.text }}>{step.n}</Text>
            </View>
            <Text style={{ fontFamily: sf.semibold, fontWeight: '400', fontSize: s(13), lineHeight: s(17), color: palette.text, marginTop: s(16) }}>
              {step.title}
            </Text>
            <Text style={{ fontFamily: sf.regular, fontWeight: '400', fontSize: s(11), lineHeight: s(15), color: '#8A8A8A', marginTop: s(4) }}>
              {step.body}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function TryPhoto({ scale, onPress }: { scale: number; onPress: () => void }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('home.tryPhoto')}
      onPress={onPress}
      style={({ pressed }) => [
        {
          marginTop: s(12),
          marginHorizontal: s(20),
          backgroundColor: palette.white,
          borderWidth: 1,
          borderColor: HAIRLINE,
          borderRadius: s(22),
          minHeight: s(72),
          paddingHorizontal: s(12),
          paddingVertical: s(10),
          flexDirection: 'row',
          alignItems: 'center',
        },
        pressed && styles.pressed,
      ]}>
      <Image
        source={require('@/assets/images/home/recent-y2k.png')}
        contentFit="cover"
        accessible={false}
        style={{ width: s(48), height: s(52), borderRadius: s(12) }}
      />
      <View style={{ flex: 1, marginLeft: s(12) }}>
        <Text style={{ fontFamily: sf.semibold, fontWeight: '400', fontSize: s(14), lineHeight: s(18), color: palette.text }}>
          {t('home.tryPhoto')}
        </Text>
        <Text style={{ fontFamily: sf.regular, fontWeight: '400', fontSize: s(12), lineHeight: s(16), color: '#8A8A8A', marginTop: s(2) }}>
          {t('home.tryPhotoBody')}
        </Text>
      </View>
      <Image
        source={require('@/assets/images/home/chevron.png')}
        contentFit="contain"
        accessible={false}
        style={{ width: s(8), height: s(14), marginLeft: s(8) }}
      />
    </Pressable>
  );
}

function SectionTitle({
  scale,
  title,
  action,
  onAction,
  trailing,
  inset = true,
}: {
  scale: number;
  title: string;
  action?: string;
  onAction?: () => void;
  trailing?: ReactNode;
  inset?: boolean;
}) {
  const s = (value: number) => value * scale;
  return (
    <View style={[styles.sectionTitle, inset && { paddingHorizontal: s(20) }]}>
      <Text style={[styles.sectionLabel, { fontSize: s(16), lineHeight: s(20) }]}>{title}</Text>
      {trailing}
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
          <Text style={[styles.sectionAction, { fontSize: s(13), lineHeight: s(18) }]}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const bannerFill = Platform.select({
  web: {
    backgroundImage: 'linear-gradient(90deg, rgba(18,18,18,0.11) 0%, rgba(120,120,120,0.11) 100%)',
  },
  default: {
    experimental_backgroundImage: 'linear-gradient(90deg, rgba(18,18,18,0.11) 0%, rgba(120,120,120,0.11) 100%)',
  },
}) as ViewStyle;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  hiRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hi: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
    flexShrink: 1,
  },
  greeting: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.background,
    borderWidth: 0.5,
    borderColor: palette.text,
  },
  bannerCount: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  goPro: {
    alignSelf: 'flex-start',
    fontFamily: sf.medium,
    color: palette.textMuted,
    fontWeight: '400',
    borderBottomColor: GOLD,
  },
  searchCard: {
    backgroundColor: CARD,
    alignItems: 'center',
    overflow: 'hidden',
  },
  heroBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: sf.semibold,
    color: CREAM,
    fontWeight: '400',
    textAlign: 'center',
  },
  heroAction: {
    fontFamily: sf.medium,
    color: CREAM,
    fontWeight: '400',
    textAlign: 'center',
  },
  heroSub: {
    fontFamily: sf.light,
    color: SUB,
    fontWeight: '400',
    textAlign: 'center',
  },
  heroButtons: {
    alignSelf: 'stretch',
    flexDirection: 'row',
  },
  uploadButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CREAM,
  },
  uploadLabel: {
    fontFamily: sf.semibold,
    color: CARD,
    fontWeight: '400',
  },
  cameraButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: CREAM,
  },
  cameraLabel: {
    fontFamily: sf.semibold,
    color: CREAM,
    fontWeight: '400',
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  sectionAction: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  capsule: {
    fontFamily: sf.medium,
    color: palette.white,
    fontWeight: '400',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: DASH,
  },
  emptyTitle: {
    fontFamily: sf.medium,
    color: MUTED,
    fontWeight: '400',
    textAlign: 'center',
  },
  emptyBody: {
    fontFamily: sf.regular,
    color: MUTED_SOFT,
    fontWeight: '400',
    textAlign: 'center',
  },
  recentTitle: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  recentMeta: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  dropCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.72)',
    overflow: 'hidden',
  },
  dropVeil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(247,246,243,0.28)',
  },
  store: {
    fontFamily: sf.regular,
    color: '#9A9A9A',
    fontWeight: '400',
  },
  product: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceNow: {
    fontFamily: sf.medium,
    color: palette.text,
    fontWeight: '400',
  },
  priceWas: {
    fontFamily: sf.medium,
    color: PRICE_WAS,
    fontWeight: '400',
    textDecorationLine: 'line-through',
  },
  priceOff: {
    fontFamily: sf.medium,
    color: PRICE_OFF,
    fontWeight: '400',
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.text,
  },
  proLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  trendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  pressed: {
    opacity: 0.85,
  },
});
