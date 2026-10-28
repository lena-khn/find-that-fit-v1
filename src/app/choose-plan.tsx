import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ScreenGrid } from '@/components/screen-grid';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { androidPillText } from '@/lib/pill-text';
import { pinnedBottom } from '@/lib/screen-gap';

const LOGO_WIDTH = 176;
const LOGO_HEIGHT = LOGO_WIDTH * (91 / 570);

const PRO_BG = '#2A2A2A';
const PRO_SUB = '#BDBDBD';
const GOLD = '#FFBB00';
const NOTE = '#8A8A8A';

const FREE_FEATURES = ['plan.freeSearch', 'plan.freeCompare', 'plan.freeCollections'] as const;
const PRO_FEATURES = ['plan.proSearch', 'plan.proCompare', 'plan.proAlerts', 'plan.proFilters', 'plan.proCollections'] as const;

type Plan = 'free' | 'pro';

export default function ChoosePlanScreen() {
  const { t } = useTranslation();
  const { scale, frameWidth, originX, insets } = usePhoneFrame();
  const { name } = useLocalSearchParams<{ name?: string }>();
  const accountName = typeof name === 'string' ? name.trim() : '';
  const [plan, setPlan] = useState<Plan>('free');
  const s = (value: number) => value * scale;

  return (
    <View style={styles.screen}>
      <View style={{ width: frameWidth, flex: 1, marginLeft: originX }}>
        <ScreenGrid scale={scale} />
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingTop: Math.max(insets.top + s(16), s(48)),
            paddingBottom: pinnedBottom(scale, insets.bottom),
            paddingHorizontal: s(29),
          }}>
          <Image
            source={require('@/assets/images/choose-plan/logo.png')}
            contentFit="contain"
            accessibilityLabel="FindThatFit"
            style={{ alignSelf: 'center', width: s(LOGO_WIDTH), height: s(LOGO_HEIGHT) }}
          />

          <Text style={[styles.headline, { marginTop: s(28), fontSize: s(30), lineHeight: s(36) }]}>
            <Text style={styles.headlineLead}>
              {accountName ? t('plan.welcomeName', { name: accountName }) : `${t('plan.welcome')}.`}
              {'\n'}
            </Text>
            <Text style={styles.headlineStrong}>{t('plan.pick')}</Text>
          </Text>

          <Text style={[styles.subtext, { marginTop: s(12), fontSize: s(13), lineHeight: s(18) }]}>{t('plan.sub')}</Text>

          <PlanCard scale={scale} selected={plan === 'free'} onPress={() => setPlan('free')} tone="free">
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { fontSize: s(16), lineHeight: s(20), color: palette.text }]}>{t('plan.free')}</Text>
              <Text style={[styles.cardTitle, { fontSize: s(16), lineHeight: s(20), color: palette.text }]}>$0</Text>
            </View>
            <Text style={[styles.cardSub, { marginTop: s(4), fontSize: s(13), lineHeight: s(18) }]}>{t('plan.freeSub')}</Text>
            <View style={{ marginTop: s(20), gap: s(8) }}>
              {FREE_FEATURES.map((feature) => (
                <Feature key={feature} label={t(feature)} tone="free" scale={scale} />
              ))}
            </View>
          </PlanCard>

          <PlanCard scale={scale} selected={plan === 'pro'} onPress={() => setPlan('pro')} tone="pro">
            <View style={[styles.cardHeader, { alignItems: 'center' }]}>
              <View style={[styles.proTitleRow, { gap: s(8), flexShrink: 1 }]}>
                <Text style={[styles.cardTitle, { fontSize: s(16), lineHeight: s(20), color: palette.white }]}>{t('common.pro')}</Text>
                <View
                  style={[
                    styles.badge,
                    {
                      height: s(18),
                      borderRadius: s(9),
                      paddingHorizontal: s(8),
                      gap: s(4),
                    },
                  ]}>
                  <Image
                    source={require('@/assets/images/choose-plan/bolt.png')}
                    contentFit="contain"
                    accessible={false}
                    style={{ width: s(8), height: s(11) }}
                  />
                  <Text style={[styles.badgeText, { fontSize: s(10) }, androidPillText]}>{t('plan.saveYearly')}</Text>
                </View>
              </View>
            </View>
            <Text style={[styles.proSub, { marginTop: s(6), fontSize: s(13), lineHeight: s(18) }]}>{t('plan.proPrice')}</Text>
            <View style={{ marginTop: s(20), gap: s(8) }}>
              {PRO_FEATURES.map((feature) => (
                <Feature key={feature} label={t(feature)} tone="pro" scale={scale} />
              ))}
            </View>
          </PlanCard>

          <Text style={[styles.note, { marginTop: s(16), fontSize: s(12), lineHeight: s(16) }]}>{t('plan.switchNote')}</Text>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(plan === 'pro' ? '/paywall' : '/quick-permissions')}
            style={({ pressed }) => [
              styles.button,
              {
                marginTop: s(16),
                height: s(51),
                borderRadius: s(26),
              },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.buttonLabel, { fontSize: s(16) }]}>
              {plan === 'free' ? t('plan.startFree') : t('plan.continuePro')}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    </View>
  );
}

function PlanCard({
  scale,
  selected,
  onPress,
  tone,
  children,
}: {
  scale: number;
  selected: boolean;
  onPress: () => void;
  tone: Plan;
  children: ReactNode;
}) {
  const s = (value: number) => value * scale;
  const selectedBorder = tone === 'free' ? palette.textSubtle : GOLD;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.card,
        tone === 'pro' ? styles.proCard : styles.freeCard,
        {
          marginTop: s(tone === 'free' ? 22 : 16),
          borderRadius: s(24),
          paddingTop: s(tone === 'free' ? 18 : 16),
          paddingBottom: s(18),
          paddingHorizontal: s(26),
          borderWidth: tone === 'pro' ? 2 : 1,
          borderColor: selected ? selectedBorder : 'transparent',
        },
      ]}>
      {children}
    </Pressable>
  );
}

function Feature({ label, tone, scale }: { label: string; tone: Plan; scale: number }) {
  const color = tone === 'free' ? palette.text : palette.white;
  const s = (value: number) => value * scale;
  return (
    <View style={[styles.feature, { gap: s(10) }]}>
      <Image
        source={
          tone === 'free'
            ? require('@/assets/images/choose-plan/check-free.png')
            : require('@/assets/images/choose-plan/check-pro.png')
        }
        contentFit="contain"
        accessible={false}
        style={{ width: s(16), height: s(16) }}
      />
      <Text style={[styles.featureText, { fontSize: s(14), lineHeight: s(20), color }]}>{label}</Text>
    </View>
  );
}

const cardShadow = Platform.select({
  web: { boxShadow: '1px 3px 5px rgba(0, 0, 0, 0.1)' },
  default: {
    shadowColor: '#000000',
    shadowOffset: { width: 1, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
  },
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  headline: {
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  headlineLead: {
    fontFamily: sf.medium,
    color: palette.textMuted,
    fontWeight: '400',
  },
  headlineStrong: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  subtext: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  card: {
    ...cardShadow,
  },
  freeCard: {
    backgroundColor: palette.white,
  },
  proCard: {
    backgroundColor: PRO_BG,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  proTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  cardTitle: {
    fontFamily: sf.semibold,
    fontWeight: '400',
  },
  cardSub: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  proSub: {
    fontFamily: sf.regular,
    color: PRO_SUB,
    fontWeight: '400',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD,
  },
  badgeText: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureText: {
    flexShrink: 1,
    fontFamily: sf.light,
    fontWeight: '400',
  },
  note: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: NOTE,
    fontWeight: '400',
  },
  button: {
    alignSelf: 'stretch',
    backgroundColor: palette.logo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
});
