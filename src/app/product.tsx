import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type ViewStyle } from 'react-native';

import { SaveCollectionSheet } from '@/components/collections/save-collection-sheet';
import { SaveToast } from '@/components/collections/save-toast';
import { UnsaveSheet } from '@/components/collections/unsave-sheet';
import { MatchPill } from '@/components/matches/match-pill';
import { ReportMatchSheet } from '@/components/product/report-sheet';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { toggleItemAlert, useAlertOn } from '@/lib/alerts';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';
import { unsaveItem } from '@/lib/collections';
import { useItemNote } from '@/lib/item-notes';
import { formatMoney, formatPrice } from '@/lib/matches';
import { androidPillText } from '@/lib/pill-text';
import { productDetail, type ProductOffer } from '@/lib/product-detail';
import { useProfile } from '@/lib/profile';
import { useSavedMap } from '@/lib/saved-matches';

const PHOTO = '#B4B4B4';
const GREEN = '#60BA6A';
const INK = '#2A2A2A';
const CONFIDENCE = '#6E6E6E';
const MUTED = '#8A8A8A';
const SEE_MORE = '#A3A3A3';
const LINE = '#E4E4E4';
const HAIRLINE = '#EAEAEA';
const SLIDES = 3;

function money(amount: number, currency?: string) {
  return currency ? formatMoney(amount, currency) : formatPrice(amount);
}

const bannerFill = Platform.select({
  web: {
    backgroundImage: 'linear-gradient(90deg, rgba(18,18,18,0.11) 0%, rgba(120,120,120,0.11) 100%)',
  },
  default: {
    experimental_backgroundImage: 'linear-gradient(90deg, rgba(18,18,18,0.11) 0%, rgba(120,120,120,0.11) 100%)',
  },
}) as ViewStyle;

const BACK = require('@/assets/images/product/back.png');
const HEART = require('@/assets/images/product/heart.png');
const HEART_ON = require('@/assets/images/product/heart-filled.png');
const BAG = require('@/assets/images/product/bag.png');
const CHEVRON = require('@/assets/images/product/chevron.png');
const EXTERNAL = require('@/assets/images/product/external.png');
const CHART = require('@/assets/images/product/chart.png');
const LOCK = require('@/assets/images/product/lock.png');
const NOTE = require('@/assets/images/product/note.png');
const REPORT = require('@/assets/images/product/report.png');

type Sheet = 'report' | null;

type Banner = { message: string; collectionId?: string; id?: number };

export default function ProductScreen() {
  const { t } = useTranslation();
  const { id, noted } = useLocalSearchParams<{ id?: string; noted?: string }>();
  const detail = productDetail(typeof id === 'string' ? id : undefined);
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const saved = Boolean(useSavedMap()[detail.id]);
  const free = useProfile().plan === 'Free';
  const alertOn = useAlertOn(detail.id);
  const offers = free ? detail.offers.slice(0, 3) : detail.offers;
  const photos = (detail.images ?? []).filter((url) => url.startsWith('http')).slice(0, SLIDES);
  const slideCount = photos.length > 0 ? photos.length : SLIDES;
  const pageScroll = useRef<ScrollView>(null);
  const carousel = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const [sheet, setSheet] = useState<Sheet>(null);
  const note = useItemNote(detail.id);
  const [saving, setSaving] = useState(false);
  const [confirmUnsave, setConfirmUnsave] = useState(false);
  const [toast, setToast] = useState<Banner | null>(null);

  useEffect(() => {
    if (noted !== '1') return;
    setToast({ message: t('product.noteSaved') });
    router.setParams({ noted: undefined });
  }, [noted]);

  useEffect(() => {
    setPage(0);
    setSheet(null);
    carousel.current?.scrollTo({ x: 0, animated: false });
    pageScroll.current?.scrollTo({ y: 0, animated: false });
  }, [detail.id]);

  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(slideCount - 1, next));
    carousel.current?.scrollTo({ x: clamped * column, animated: true });
    setPage(clamped);
  };

  const onCarouselEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / Math.max(column, 1));
    setPage(Math.max(0, Math.min(slideCount - 1, next)));
  };

  const back = () => {
    goBack('/results');
  };

  const openLink = (store: string) => {
    const offer = detail.offers.find((item) => item.store === store);
    router.push({
      pathname: '/redirect',
      params: {
        id: detail.id,
        store,
        name: detail.name,
        price: String(offer?.price ?? detail.price),
        kind: detail.kind,
      },
    });
  };

  const barPad = pinnedBottom(scale, insets.bottom);
  const barHeight = s(12) + s(50) + barPad;
  const badgeHeight = s(23);

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <ScrollView
          ref={pageScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: barHeight + s(CONTENT_GAP) }}>
          <View style={{ height: s(423), backgroundColor: PHOTO }}>
            <ScrollView
              ref={carousel}
              horizontal
              pagingEnabled
              bounces={false}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={onCarouselEnd}
              onScrollEndDrag={onCarouselEnd}
              scrollEventThrottle={16}>
              {Array.from({ length: slideCount }, (_, index) => (
                <View key={index} style={{ width: column, height: s(423), backgroundColor: PHOTO }}>
                  {photos[index] ? <Image source={{ uri: photos[index] }} contentFit="cover" style={StyleSheet.absoluteFill} /> : null}
                </View>
              ))}
            </ScrollView>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              hitSlop={10}
              onPress={back}
              style={{ position: 'absolute', top: Math.max(s(28), insets.top + s(16)), left: s(16), width: s(28), height: s(28) }}>
              <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={saved ? t('common.unsave') : t('matches.save')}
              hitSlop={10}
              onPress={() => (saved ? setConfirmUnsave(true) : setSaving(true))}
              style={{ position: 'absolute', top: Math.max(s(28), insets.top + s(16)), right: s(16), width: s(28), height: s(28), alignItems: 'flex-end' }}>
              <Image source={saved ? HEART_ON : HEART} contentFit="contain" style={{ width: s(22), height: s(22) }} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('product.previous')}
              disabled={page === 0}
              onPress={() => go(page - 1)}
              style={[styles.arrow, { left: s(8), opacity: page === 0 ? 0.28 : 1 }]}>
              <Image source={CHEVRON} contentFit="contain" style={{ width: s(12), height: s(20), transform: [{ rotate: '180deg' }] }} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('product.next')}
              disabled={page === slideCount - 1}
              onPress={() => go(page + 1)}
              style={[styles.arrow, { right: s(8), opacity: page === slideCount - 1 ? 0.28 : 1 }]}>
              <Image source={CHEVRON} contentFit="contain" style={{ width: s(12), height: s(20) }} />
            </Pressable>
            <View pointerEvents="none" style={[styles.dots, { bottom: s(16), gap: 4 * scale }]}>
              {Array.from({ length: slideCount }, (_, index) => {
                const active = index === page;
                const height = 5 * scale;
                return (
                  <View
                    key={index}
                    style={{
                      width: (active ? 17 : 5) * scale,
                      height,
                      borderRadius: height / 2,
                      backgroundColor: active ? palette.text : palette.dot,
                    }}
                  />
                );
              })}
            </View>
          </View>

          <View style={{ paddingHorizontal: s(22) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(8), marginTop: s(16) }}>
              <MatchPill kind={detail.kind} height={badgeHeight} />
              <Text style={[styles.confidence, { flex: 1, fontSize: s(12), lineHeight: s(16) }]}>
                {t(
                  detail.kind === 'exact'
                    ? 'product.confidenceExact'
                    : detail.kind === 'close'
                      ? 'product.confidenceClose'
                      : detail.kind === 'similar'
                        ? 'product.confidenceSimilar'
                        : 'product.confidenceDupe',
                )}
              </Text>
            </View>
            <Text style={[styles.store, { fontSize: s(14), lineHeight: s(18), marginTop: s(18) }]}>{detail.store}</Text>
            <Text style={[styles.name, { fontSize: s(18), lineHeight: s(23), marginTop: s(6) }]}>{detail.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', flexWrap: 'wrap', marginTop: s(6) }}>
              <Text style={[styles.price, { fontSize: s(26), lineHeight: s(32) }]}>{money(detail.price, detail.currency)}</Text>
              <View style={{ marginLeft: s(8), marginBottom: s(Platform.OS === 'android' ? 7 : 4), flexShrink: 0, justifyContent: 'center' }}>
                <Text style={[styles.was, { fontSize: s(15), lineHeight: s(20) }]}>{money(detail.compareAt, detail.currency)}</Text>
                <View
                  pointerEvents="none"
                  style={[styles.strike, Platform.OS === 'android' ? { top: s(8) } : null]}
                />
              </View>
              <Text style={[styles.meta, { fontSize: s(13), lineHeight: s(18), marginLeft: s(6), marginBottom: s(5), flexShrink: 0 }]}>
                {t('product.lowestOf', { count: offers.length })}
              </Text>
            </View>

            <Text style={[styles.section, { fontSize: s(15), lineHeight: s(20), marginTop: s(26) }]}>{t('product.condition')}</Text>
            <View style={{ flexDirection: 'row', gap: s(8), marginTop: s(10) }}>
              <StatusChip label={t('common.new')} active={!detail.preOwned} s={s} />
              <StatusChip label={t('common.preOwned')} active={detail.preOwned} s={s} />
            </View>

            <Text style={[styles.section, { fontSize: s(15), lineHeight: s(20), marginTop: s(28) }]}>{t('product.compare')}</Text>
          </View>

          <View
            style={{
              marginTop: s(12),
              marginHorizontal: s(22),
              borderRadius: s(16),
              borderWidth: 1,
              borderColor: HAIRLINE,
              backgroundColor: palette.white,
              overflow: 'hidden',
            }}>
            {free ? (
              offers.map((offer, index) => <OfferRow key={`${offer.store}-${index}`} offer={offer} index={index} s={s} currency={detail.currency} onPress={() => openLink(offer.store)} label={t('product.openStore', { store: offer.store })} lowestLabel={t('product.lowest')} />)
            ) : (
              <ScrollView
                nestedScrollEnabled
                scrollEnabled={offers.length > 7}
                showsVerticalScrollIndicator={offers.length > 7}
                style={{ maxHeight: s(46) * 7 }}>
                {offers.map((offer, index) => (
                  <OfferRow key={`${offer.store}-${index}`} offer={offer} index={index} s={s} currency={detail.currency} onPress={() => openLink(offer.store)} label={t('product.openStore', { store: offer.store })} lowestLabel={t('product.lowest')} />
                ))}
              </ScrollView>
            )}
          </View>

          <View style={{ paddingHorizontal: s(22) }}>
            <Text style={[styles.section, { fontSize: s(15), lineHeight: s(20), marginTop: s(26) }]}>{t('product.ships')}</Text>
            <View style={{ flexDirection: 'row', gap: s(8), marginTop: s(10) }}>
              <StatusChip label={t('common.available')} active={detail.available} s={s} />
              <StatusChip label={t('common.notAvailable')} active={!detail.available} s={s} />
            </View>

            <Pressable
              accessibilityRole={free ? 'button' : 'switch'}
              accessibilityLabel={t('product.tellDrop')}
              accessibilityState={free ? undefined : { checked: alertOn }}
              onPress={() => {
                if (free) {
                  router.push('/paywall');
                  return;
                }
                const next = !alertOn;
                toggleItemAlert(detail.id);
                if (next) setToast({ message: t('product.alertOn'), id: Date.now() });
              }}
              style={[
                bannerFill,
                {
                  marginTop: s(24),
                  height: s(59),
                  borderRadius: s(30),
                  paddingLeft: s(7),
                  paddingRight: s(16),
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: palette.background,
                  borderWidth: 0.5,
                  borderColor: palette.text,
                },
              ]}>
              <View
                style={{
                  width: s(45),
                  height: s(45),
                  borderRadius: s(23),
                  backgroundColor: INK,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Image source={CHART} contentFit="contain" style={{ width: s(18), height: s(18) }} />
              </View>
              <View style={{ flex: 1, marginLeft: s(12) }}>
                <Text style={[styles.alertTitle, { fontSize: s(13), lineHeight: s(16) }]} numberOfLines={1}>
                  {t('product.tellDrop')}
                </Text>
                <Text style={[styles.alertBody, { fontSize: s(12), lineHeight: s(16), marginTop: s(1) }]} numberOfLines={1}>
                  {t('product.alertsBody')}
                </Text>
              </View>
              {free ? (
                <Image source={LOCK} contentFit="contain" style={{ width: s(16), height: s(18), marginLeft: s(8) }} />
              ) : (
                <View
                  style={{
                    width: s(48),
                    height: s(28),
                    borderRadius: s(14),
                    backgroundColor: alertOn ? GREEN : '#D5D5D5',
                    justifyContent: 'center',
                    paddingHorizontal: s(3),
                    marginLeft: s(8),
                  }}>
                  <View
                    style={{
                      width: s(22),
                      height: s(22),
                      borderRadius: s(11),
                      backgroundColor: palette.white,
                      alignSelf: alertOn ? 'flex-end' : 'flex-start',
                    }}
                  />
                </View>
              )}
            </Pressable>

            <View style={{ marginTop: s(28), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[styles.section, { fontSize: s(16), lineHeight: s(21) }]}>{t('product.similar')}</Text>
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => router.dismissTo({ pathname: '/results', params: { tab: 'similar' } })}>
                <Text style={[styles.seeMore, { fontSize: s(13), lineHeight: s(17) }]}>{t('common.seeMore')}</Text>
              </Pressable>
            </View>
          </View>

          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: s(22), paddingTop: s(14), gap: s(8) }}>
            {detail.similar.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${money(item.price, item.currency)}`}
                onPress={() => router.push({ pathname: '/product', params: { id: item.id } })}
                style={{ width: s(139) }}>
                <View style={{ height: s(150), borderRadius: s(22), backgroundColor: PHOTO }} />
                <Text style={[styles.altName, { fontSize: s(12), lineHeight: s(16), marginTop: s(8) }]} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={[styles.altPrice, { fontSize: s(13), lineHeight: s(17), marginTop: s(2) }]}>{money(item.price, item.currency)}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View
            style={{
              marginTop: s(28),
              marginHorizontal: s(22),
              backgroundColor: palette.white,
              borderRadius: s(16),
              borderWidth: 1,
              borderColor: HAIRLINE,
              overflow: 'hidden',
            }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/note', params: { id: detail.id } })}
              style={[styles.actionRow, { minHeight: s(52), paddingHorizontal: s(14), paddingVertical: s(14) }]}>
              <Image source={NOTE} contentFit="contain" style={{ width: s(18), height: s(18) }} />
              <View style={{ flex: 1, marginLeft: s(12) }}>
                <Text style={[styles.actionLabel, { fontSize: s(15), lineHeight: s(20) }]}>{t('product.addNote')}</Text>
                {note ? (
                  <Text style={[styles.notePreview, { fontSize: s(12), lineHeight: s(16), marginTop: s(2) }]} numberOfLines={1}>
                    {note}
                  </Text>
                ) : null}
              </View>
              <Image source={CHEVRON} contentFit="contain" style={{ width: s(8), height: s(14) }} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setSheet('report')}
              style={[styles.actionRow, styles.actionDivider, { minHeight: s(52), paddingHorizontal: s(14), paddingVertical: s(14) }]}>
              <Image source={REPORT} contentFit="contain" style={{ width: s(18), height: s(18) }} />
              <Text style={[styles.actionLabel, { flex: 1, marginLeft: s(12), fontSize: s(15), lineHeight: s(20) }]}>{t('product.report')}</Text>
              <Image source={CHEVRON} contentFit="contain" style={{ width: s(8), height: s(14) }} />
            </Pressable>
          </View>
        </ScrollView>

        <View style={[styles.bar, { paddingTop: s(12), paddingBottom: barPad, paddingHorizontal: s(22), gap: s(12) }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={saved ? t('common.unsave') : t('matches.save')}
            onPress={() => (saved ? setConfirmUnsave(true) : setSaving(true))}
            style={{
              width: s(50),
              height: s(50),
              borderRadius: s(25),
              borderWidth: 1,
              borderColor: '#D9D9D9',
              backgroundColor: palette.white,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Image source={saved ? HEART_ON : HEART} contentFit="contain" style={{ width: s(20), height: s(20) }} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('product.buyAt', { store: detail.store })}
            onPress={() => openLink(detail.store)}
            style={{
              flex: 1,
              height: s(50),
              borderRadius: s(25),
              backgroundColor: palette.text,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: s(8),
              paddingHorizontal: s(16),
            }}>
            <Text style={[styles.buyLabel, { fontSize: s(16), lineHeight: s(20) }]} numberOfLines={1}>
              {t('product.buy', { store: detail.store, price: money(detail.price, detail.currency) })}
            </Text>
            <Image source={EXTERNAL} contentFit="contain" tintColor={palette.white} style={{ width: s(14), height: s(14) }} />
          </Pressable>
        </View>
        {toast ? (
          <SaveToast
            key={toast.id ?? toast.message}
            message={toast.message}
            top={Math.max(insets.top + s(8), s(12))}
            scale={scale}
            onDismiss={() => setToast(null)}
            onView={
              toast.collectionId
                ? () => {
                    const id = toast.collectionId;
                    setToast(null);
                    if (id) router.push({ pathname: '/collections', params: { id } });
                  }
                : undefined
            }
          />
        ) : null}
      </View>

      <SaveCollectionSheet
        visible={saving}
        productId={detail.id}
        scale={scale}
        width={column}
        bottom={Math.max(s(16), insets.bottom)}
        onClose={() => setSaving(false)}
        onSaved={(result) => setToast({ message: `Saved to ${result.name}`, collectionId: result.id })}
      />
      <UnsaveSheet
        visible={confirmUnsave}
        scale={scale}
        width={column}
        bottom={Math.max(s(16), insets.bottom)}
        onCancel={() => setConfirmUnsave(false)}
        onConfirm={() => {
          unsaveItem(detail.id);
          setConfirmUnsave(false);
        }}
      />

      <ReportMatchSheet
        visible={sheet === 'report'}
        scale={scale}
        width={column}
        bottom={Math.max(s(16), insets.bottom)}
        name={detail.name}
        store={detail.store}
        kind={detail.kind}
        onClose={() => setSheet(null)}
      />

    </View>
  );
}

function OfferRow({
  offer,
  index,
  s,
  onPress,
  label,
  lowestLabel,
  currency,
}: {
  offer: ProductOffer;
  index: number;
  s: (value: number) => number;
  onPress: () => void;
  label: string;
  lowestLabel: string;
  currency?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        height: s(46),
        paddingHorizontal: s(14),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
        borderTopWidth: index === 0 ? 0 : StyleSheet.hairlineWidth,
        borderTopColor: LINE,
      }}>
      <Image source={BAG} contentFit="contain" style={{ width: s(16), height: s(16) }} />
      <Text style={[styles.rowStore, { fontSize: s(14), lineHeight: s(18) }]} numberOfLines={1}>
        {offer.store}
        {offer.lowest ? <Text style={{ color: GREEN }}> {lowestLabel}</Text> : null}
      </Text>
      <Text style={[styles.rowPrice, { fontSize: s(14), lineHeight: s(18) }]}>{money(offer.price, currency)}</Text>
      <Image source={EXTERNAL} contentFit="contain" style={{ width: s(13), height: s(13) }} />
    </Pressable>
  );
}

function StatusChip({ label, active, s }: { label: string; active: boolean; s: (value: number) => number }) {
  return (
    <View
      style={{
        height: s(28),
        paddingHorizontal: s(14),
        borderRadius: s(14),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? INK : '#E6E5E1',
        borderWidth: 1,
        borderColor: active ? INK : '#E6E5E1',
      }}>
      <Text
        style={[
          { fontFamily: sf.medium, fontWeight: '400', fontSize: s(13), color: active ? palette.white : MUTED },
          Platform.OS === 'android' ? androidPillText : { lineHeight: s(16) },
        ]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  arrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -18,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confidence: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: CONFIDENCE,
  },
  store: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  name: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  price: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  was: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#A8A8A8',
  },
  strike: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
    backgroundColor: '#A8A8A8',
  },
  meta: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: GREEN,
  },
  section: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  rowStore: {
    flex: 1,
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  rowPrice: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.text,
  },
  alertTitle: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  alertBody: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: CONFIDENCE,
  },
  seeMore: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: SEE_MORE,
  },
  altName: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  altPrice: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.text,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: LINE,
  },
  actionLabel: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  notePreview: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: CONFIDENCE,
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: LINE,
  },
  buyLabel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
});
