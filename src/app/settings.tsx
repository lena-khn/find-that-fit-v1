import { Image } from '@/components/sharp-image';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';

import { HomeTabBar } from '@/components/home/tab-bar';
import { LogoutSheet } from '@/components/logout-sheet';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { pinnedBottom } from '@/lib/screen-gap';
import { normalizeLanguage } from '@/i18n/languages';
import { regionSummary } from '@/lib/countries';
import { consumeLogoutConfirm } from '@/lib/logout-confirm';
import { goBack, leaveToWelcome } from '@/lib/navigation';
import { hydrateProfile, useProfile } from '@/lib/profile';

const BACK = require('@/assets/images/product/back.png');
const CHEVRON = require('@/assets/images/home/chevron.png');
const LOGOUT = require('@/assets/images/profile/logout.png');

const HAIRLINE = '#EAEAEA';
const CHEVRON_COLOR = '#787878';
const VALUE = '#999999';
const DANGER = '#D4585E';

type Item = {
  label: string;
  value?: string;
  href: Href;
};

export default function SettingsScreen() {
  const { t } = useTranslation();
  const profile = useProfile();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const tabBottom = pinnedBottom(scale, insets.bottom);
  const [logout, setLogout] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (consumeLogoutConfirm()) setLogout(true);
    }, []),
  );

  useEffect(() => {
    void hydrateProfile();
  }, []);

  const languageCode = normalizeLanguage(profile.language);
  const account: Item[] = [
    { label: t('settings.email'), value: profile.email, href: '/email' },
    { label: t('settings.password'), value: t('settings.change'), href: '/password' },
    { label: t('settings.connected'), value: t('common.google'), href: '/accounts' },
  ];
  const preferences: Item[] = [
    { label: t('settings.region'), value: regionSummary(profile.region, profile.currencyCode), href: '/region' },
    { label: t('settings.language'), value: t(`languages.${languageCode}`), href: '/language' },
  ];
  const plan: Item[] = [{ label: t('settings.subscription'), value: profile.plan === 'Free' ? t('common.free') : profile.plan, href: '/billing' }];
  const history: Item[] = [{ label: t('settings.clearHistory'), href: { pathname: '/history', params: { clear: '1' } } }];
  const about: Item[] = [
    { label: t('settings.help'), href: '/help' },
    { label: t('settings.terms'), href: '/terms' },
    { label: t('settings.privacy'), href: '/privacy' },
  ];

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: s(61) + tabBottom + s(24) }}>
          <View style={{ marginTop: Math.max(insets.top + s(8), s(36)), height: s(34), justifyContent: 'center' }}>
            <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{t('settings.title')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              hitSlop={10}
              onPress={() => goBack('/profile')}
              style={{ position: 'absolute', left: s(16), width: s(28), height: s(28), justifyContent: 'center' }}>
              <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
            </Pressable>
          </View>

          <Section scale={scale} title={t('settings.account')} first>
            <Group scale={scale} items={account} />
          </Section>
          <Section scale={scale} title={t('settings.preferences')}>
            <Group scale={scale} items={preferences} />
          </Section>
          <Section scale={scale} title={t('settings.plan')}>
            <Group scale={scale} items={plan} />
          </Section>
          <Section scale={scale} title={t('settings.history')}>
            <Group scale={scale} items={history} />
          </Section>
          <Section scale={scale} title={t('settings.about')}>
            <Group scale={scale} items={about} />
          </Section>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settings.logout')}
            onPress={() => setLogout(true)}
            style={{
              marginTop: s(16),
              marginHorizontal: s(24),
              height: s(44),
              borderRadius: s(16),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: HAIRLINE,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: s(8),
            }}>
            <Image source={LOGOUT} contentFit="contain" style={{ width: s(16), height: s(16) }} />
            <Text style={[styles.logout, { fontSize: s(15), lineHeight: s(20) }]}>{t('settings.logout')}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settings.deleteAccount')}
            onPress={() => router.push('/delete-account')}
            style={{ marginTop: s(14), marginBottom: s(8), alignItems: 'center', paddingVertical: s(4) }}>
            <Text style={[styles.delete, { fontSize: s(15), lineHeight: s(20) }]}>{t('settings.deleteAccount')}</Text>
          </Pressable>
        </ScrollView>
        <HomeTabBar scale={scale} bottom={tabBottom} active="home" />
        <LogoutSheet
          visible={logout}
          scale={scale}
          width={column}
          bottom={tabBottom}
          onStay={() => setLogout(false)}
          onLogout={leaveToWelcome}
        />
      </View>
    </View>
  );
}

function Section({
  scale,
  title,
  first,
  children,
}: {
  scale: number;
  title: string;
  first?: boolean;
  children: ReactNode;
}) {
  const s = (value: number) => value * scale;
  return (
    <View style={{ marginTop: first ? s(28) : s(20) }}>
      <Text style={[styles.section, { fontSize: s(15), lineHeight: s(20), marginLeft: s(24), marginBottom: s(8) }]}>{title}</Text>
      {children}
    </View>
  );
}

function Group({ scale, items }: { scale: number; items: Item[] }) {
  const s = (value: number) => value * scale;
  return (
    <View
      style={{
        marginHorizontal: s(24),
        borderRadius: s(16),
        backgroundColor: palette.white,
        borderWidth: 1,
        borderColor: HAIRLINE,
        overflow: 'hidden',
      }}>
      {items.map((item, index) => (
        <Pressable
          key={item.label}
          accessibilityRole="button"
          accessibilityLabel={item.value ? `${item.label}, ${item.value}` : item.label}
          onPress={() => router.push(item.href)}
          style={{
            minHeight: s(34),
            paddingHorizontal: s(20),
            flexDirection: 'row',
            alignItems: 'center',
            borderTopWidth: index === 0 ? 0 : 1,
            borderTopColor: HAIRLINE,
          }}>
          <Text style={[styles.label, { fontSize: s(14), lineHeight: s(18) }]} numberOfLines={1}>
            {item.label}
          </Text>
          <Text style={[styles.value, { flex: 1, fontSize: s(13), lineHeight: s(17), marginHorizontal: s(10) }]} numberOfLines={1}>
            {item.value ?? ''}
          </Text>
          <Image source={CHEVRON} contentFit="contain" tintColor={CHEVRON_COLOR} style={{ width: s(8), height: s(13) }} />
        </Pressable>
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
  title: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  section: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  label: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  value: {
    textAlign: 'right',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: VALUE,
  },
  logout: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: DANGER,
  },
  delete: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: DANGER,
  },
});
