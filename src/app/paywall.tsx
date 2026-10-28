import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack } from '@/lib/navigation';
import { getProfile, saveProfile } from '@/lib/profile';
import { androidPillText } from '@/lib/pill-text';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';

const CLOSE = require('@/assets/images/matches/dismiss.png');
const BOLT = require('@/assets/images/home/bolt.png');

const INK = '#2A2A2A';
const GOLD = '#FFBB00';
const GREEN = '#60BA6A';
const MUTED = '#8A8A8A';
const BODY = '#60605F';
const LINE = '#E2E2E2';
const HAIRLINE = '#EAEAEA';
const RING = '#C4C4C4';

type Plan = 'yearly' | 'monthly';

export default function PaywallScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [plan, setPlan] = useState<Plan>('yearly');

  const close = () => {
    if (router.canGoBack()) router.back();
    else goBack('/home');
  };

  const rows: { label: string; free: string; pro: string; check?: boolean }[] = [
    { label: t('paywall.searches'), free: t('paywall.five'), pro: t('paywall.unlimited') },
    { label: t('paywall.comparison'), free: t('paywall.top3'), pro: t('paywall.every') },
    { label: t('paywall.collections'), free: t('paywall.two'), pro: t('paywall.unlimited') },
    { label: t('paywall.alerts'), free: '—', pro: '', check: true },
    { label: t('paywall.filters'), free: t('paywall.basic'), pro: t('paywall.full') },
    { label: t('paywall.second'), free: t('paywall.picks'), pro: t('paywall.everything') },
  ];
  const cta = plan === 'yearly' ? t('paywall.ctaYear') : t('paywall.ctaMonth');

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <View style={{ marginTop: Math.max(insets.top + s(8), s(36)), marginBottom: s(CONTENT_GAP), height: s(28), justifyContent: 'center' }}>
          <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{t('paywall.title')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            hitSlop={12}
            onPress={close}
            style={{ position: 'absolute', left: s(22), width: s(28), height: s(28), justifyContent: 'center' }}>
            <Image source={CLOSE} contentFit="contain" style={{ width: s(14), height: s(14) }} />
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} bounces={false} contentContainerStyle={{ paddingBottom: pinnedBottom(scale, insets.bottom, 24) }}>
          <View
            style={{
              alignSelf: 'flex-start',
              marginTop: s(20),
              marginLeft: s(26),
              height: s(28),
              borderRadius: s(14),
              paddingHorizontal: s(12),
              backgroundColor: INK,
              flexDirection: 'row',
              alignItems: 'center',
              gap: s(6),
            }}>
            <Image source={BOLT} contentFit="contain" tintColor={GOLD} style={{ width: s(11), height: s(15) }} />
            <Text style={[styles.badgeLabel, { fontSize: s(14) }, Platform.OS === 'android' ? androidPillText : { lineHeight: s(18) }]}>
              {t('paywall.pro')}
            </Text>
          </View>

          <Text style={{ fontSize: s(30), lineHeight: s(36), marginTop: s(28), marginHorizontal: s(26) }}>
            <Text style={styles.headlineLead}>{t('paywall.lead')}{'\n'}</Text>
            <Text style={styles.headlineStrong}>{t('paywall.strong')}</Text>
          </Text>
          <Text style={[styles.sub, { fontSize: s(13), lineHeight: s(18), marginTop: s(10), marginHorizontal: s(26) }]}>
            {t('paywall.sub')}
          </Text>

          <View style={[styles.card, { marginTop: s(24), marginHorizontal: s(26), borderRadius: s(16) }]}>
            <View style={{ minHeight: s(44), paddingHorizontal: s(16), flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }} />
              <Text style={[styles.col, { width: s(90), fontSize: s(13), lineHeight: s(17), textAlign: 'center' }]}>{t('paywall.free')}</Text>
              <Text style={[styles.col, { width: s(86), fontSize: s(13), lineHeight: s(17), textAlign: 'right' }]}>{t('paywall.pro')}</Text>
            </View>
            {rows.map((row) => (
              <View
                key={row.label}
                style={{
                  minHeight: s(52),
                  paddingHorizontal: s(16),
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderTopWidth: 1,
                  borderTopColor: LINE,
                }}>
                <Text style={[styles.feature, { flex: 1, fontSize: s(13), lineHeight: s(17), marginRight: s(8) }]}>{row.label}</Text>
                <Text style={[styles.free, { width: s(90), fontSize: s(13), lineHeight: s(17), textAlign: 'center' }]}>{row.free}</Text>
                <View style={{ width: s(86), alignItems: 'flex-end' }}>
                  {row.check ? (
                    <View style={[styles.pill, { height: s(22), minWidth: s(44), borderRadius: s(11), paddingHorizontal: s(12) }]}>
                      <Check size={s(10)} color={GOLD} />
                    </View>
                  ) : (
                    <View style={[styles.pill, { height: s(22), borderRadius: s(11), paddingHorizontal: s(10) }]}>
                      <Text style={[styles.pillLabel, { fontSize: s(11) }, Platform.OS === 'android' ? androidPillText : { lineHeight: s(14) }]}>
                        {row.pro}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>

          <PlanOption
            scale={scale}
            selected={plan === 'yearly'}
            title={t('paywall.yearly')}
            detail={t('paywall.yearlyDetail')}
            price={t('paywall.yearlyPrice')}
            badge={t('paywall.save')}
            onPress={() => setPlan('yearly')}
            marginTop={s(20)}
          />
          <PlanOption
            scale={scale}
            selected={plan === 'monthly'}
            title={t('paywall.monthly')}
            detail={t('paywall.monthlyDetail')}
            price={t('paywall.monthlyPrice')}
            onPress={() => setPlan('monthly')}
            marginTop={s(12)}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={cta}
            onPress={() => {
              saveProfile({ ...getProfile(), plan: plan === 'monthly' ? 'Monthly' : 'Yearly' });
              router.push({ pathname: '/pro-active', params: { period: plan } });
            }}
            style={({ pressed }) => [
              styles.cta,
              {
                marginTop: s(40),
                marginHorizontal: s(40),
                height: s(51),
                borderRadius: s(26),
              },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.ctaLabel, { fontSize: s(16), lineHeight: s(20) }]}>{cta}</Text>
          </Pressable>
        </ScrollView>
      </View>
    </View>
  );
}

function PlanOption({
  scale,
  selected,
  title,
  detail,
  price,
  badge,
  onPress,
  marginTop,
}: {
  scale: number;
  selected: boolean;
  title: string;
  detail: string;
  price: string;
  badge?: string;
  onPress: () => void;
  marginTop: number;
}) {
  const s = (value: number) => value * scale;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${title}, ${price}`}
      onPress={onPress}
      style={[
        styles.card,
        {
          marginTop,
          marginHorizontal: s(26),
          minHeight: s(76),
          borderRadius: s(16),
          paddingHorizontal: s(16),
          paddingVertical: s(14),
          flexDirection: 'row',
          alignItems: 'center',
        },
      ]}>
      <View
        style={{
          width: s(26),
          height: s(26),
          borderRadius: s(13),
          backgroundColor: selected ? GREEN : palette.white,
          borderWidth: selected ? 0 : 1.5,
          borderColor: RING,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {selected ? <Check size={s(11)} color={palette.white} /> : null}
      </View>
      <View style={{ flex: 1, marginLeft: s(12) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(8) }}>
          <Text style={[styles.planTitle, { fontSize: s(16), lineHeight: s(20) }]}>{title}</Text>
          {badge ? (
            <View
              style={{
                height: s(18),
                borderRadius: s(9),
                paddingLeft: s(6),
                paddingRight: s(8),
                backgroundColor: GOLD,
                flexDirection: 'row',
                alignItems: 'center',
                gap: s(3),
                ...(Platform.OS === 'android' ? { flexShrink: 0 } : null),
              }}>
              <Image source={BOLT} contentFit="contain" tintColor={INK} style={{ width: s(8), height: s(10) }} />
              <Text
                numberOfLines={Platform.OS === 'android' ? 1 : undefined}
                style={[
                  styles.save,
                  { fontSize: s(10) },
                  Platform.OS === 'android' ? { flexShrink: 0, ...androidPillText } : { lineHeight: s(13) },
                ]}>
                {badge}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.planDetail, { fontSize: s(12), lineHeight: s(16), marginTop: s(2) }]}>{detail}</Text>
      </View>
      <Text style={[styles.price, { fontSize: s(16), lineHeight: s(20), marginLeft: s(8) }]}>{price}</Text>
    </Pressable>
  );
}

function Check({ size, color }: { size: number; color: string }) {
  return (
    <View
      style={{
        width: size,
        height: size * 0.55,
        borderLeftWidth: Math.max(1.5, size * 0.16),
        borderBottomWidth: Math.max(1.5, size * 0.16),
        borderColor: color,
        transform: [{ rotate: '-45deg' }],
        marginTop: -size * 0.12,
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
  title: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  badgeLabel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  headlineLead: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: INK,
  },
  headlineStrong: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: '#121212',
  },
  sub: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: BODY,
  },
  card: {
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: HAIRLINE,
  },
  col: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: INK,
  },
  feature: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  free: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: INK,
  },
  pill: {
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillLabel: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: GOLD,
  },
  planTitle: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  planDetail: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
  save: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: INK,
  },
  price: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  cta: {
    backgroundColor: palette.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaLabel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  pressed: {
    opacity: 0.86,
  },
});
