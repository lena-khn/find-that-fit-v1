import { Image, type ImageSource } from '@/components/sharp-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DefaultAvatar } from '@/components/default-avatar';
import { HomeTabBar } from '@/components/home/tab-bar';
import { LogoutSheet } from '@/components/logout-sheet';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { androidPillText } from '@/lib/pill-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { useCollections } from '@/lib/collections';
import { useIntro } from '@/lib/intro';
import { leaveToWelcome } from '@/lib/navigation';
import { hydrateProfile, useProfile } from '@/lib/profile';

const GEAR = require('@/assets/images/inbox/settings.png');
const BOLT = require('@/assets/images/home/bolt.png');
const CHEVRON = require('@/assets/images/home/chevron.png');
const HISTORY = require('@/assets/images/home/history.png');
const BELL = require('@/assets/images/home/bell.png');
const ACCOUNT = require('@/assets/images/profile/account.png');
const BILL = require('@/assets/images/profile/bill.png');
const HELP = require('@/assets/images/profile/help.png');
const LOGOUT = require('@/assets/images/profile/logout.png');

const CARD = '#2A2A2A';
const ICON = '#2A2A2A';
const HAIRLINE = '#EAEAEA';
const CHEVRON_COLOR = '#787878';
const MUTED = '#8E8E8E';
const CREAM = '#F7F6F3';
const LOGOUT_RED = '#E04545';
const EDIT = require('@/assets/images/collections/edit.png');

type Row = {
  label: string;
  icon: ImageSource;
  value?: string;
  href: '/history' | '/edit-profile' | '/alerts' | '/billing' | '/settings' | '/help' | '/logout';
  danger?: boolean;
  proBadge?: boolean;
};

export default function ProfileScreen() {
  const { t } = useTranslation();
  const profile = useProfile();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const tabBottom = pinnedBottom(scale, insets.bottom);
  const [logout, setLogout] = useState(false);

  useEffect(() => {
    void hydrateProfile();
  }, []);

  const pro = profile.plan !== 'Free';
  const fresh = useIntro().account;
  const library = useCollections();
  const planValue = profile.plan === 'Free' ? t('common.free') : profile.plan;
  const pad = (count: number) => String(count).padStart(2, '0');
  const rows: Row[] = [
    { label: t('profile.searchHistory'), icon: HISTORY, value: fresh ? '0' : '24', href: '/history' },
    { label: t('profile.editProfile'), icon: ACCOUNT, href: '/edit-profile' },
    { label: t('profile.notifications'), icon: BELL, value: profile.pushEnabled ? t('common.on') : t('common.off'), href: '/alerts' },
    { label: t('profile.plan'), icon: BILL, value: pro ? undefined : planValue, href: '/billing', proBadge: pro },
    { label: t('profile.settings'), icon: GEAR, href: '/settings' },
    { label: t('profile.help'), icon: HELP, href: '/help' },
    { label: t('profile.logout'), icon: LOGOUT, href: '/logout', danger: true },
  ];

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: s(61) + tabBottom + s(24) }}>
          <View style={{ marginTop: Math.max(insets.top + s(8), s(40)), height: s(34), justifyContent: 'center' }}>
            <Text style={[styles.pageTitle, { fontSize: s(22), lineHeight: s(28), marginLeft: s(24) }]}>{t('profile.title')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('profile.settings')}
              hitSlop={8}
              onPress={() => router.push('/settings')}
              style={{
                position: 'absolute',
                right: s(20),
                width: s(32),
                height: s(32),
                borderRadius: s(16),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: '#E6E6E6',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Image source={GEAR} contentFit="contain" style={{ width: s(16), height: s(16) }} />
            </Pressable>
          </View>

          <View style={{ marginTop: s(28), marginHorizontal: s(24), flexDirection: 'row', alignItems: 'center' }}>
            <DefaultAvatar index={profile.avatarIndex} uri={profile.photoUri} size={s(58)} ring={pro} />
            <View style={{ flex: 1, marginLeft: s(12), marginRight: s(10) }}>
              <Text style={[styles.name, { fontSize: s(18), lineHeight: s(22) }]} numberOfLines={1}>
                {profile.name}
              </Text>
              <Text style={[styles.meta, { fontSize: s(13), lineHeight: s(17), marginTop: s(2) }]} numberOfLines={1}>
                {t('profile.planLine', { email: profile.email, plan: pro ? t('common.pro') : planValue })}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('profile.edit')}
              onPress={() => router.push('/edit-profile')}
              style={{
                height: s(28),
                paddingHorizontal: s(10),
                borderRadius: s(8),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: HAIRLINE,
                flexDirection: 'row',
                alignItems: 'center',
                gap: s(5),
              }}>
              <Image source={EDIT} contentFit="contain" tintColor={ICON} style={{ width: s(14), height: s(14) }} />
              <Text style={[styles.editLabel, { fontSize: s(13), lineHeight: s(16) }]}>{t('profile.edit')}</Text>
            </Pressable>
          </View>

          <View
            style={{
              marginTop: s(22),
              marginHorizontal: s(24),
              height: s(78),
              borderRadius: s(18),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: HAIRLINE,
              flexDirection: 'row',
              alignItems: 'center',
            }}>
            <Stat scale={scale} value={fresh ? '00' : pro ? '67' : '24'} label={t('profile.searches')} />
            <Stat scale={scale} value={fresh ? pad(library.savedItemIds.length) : pro ? '45' : '38'} label={t('profile.saved')} />
            <Stat scale={scale} value={fresh ? pad(library.collections.length) : pro ? '03' : '02'} label={t('profile.collections')} />
          </View>

          <View
            style={{
              marginTop: s(22),
              marginHorizontal: s(22),
              borderRadius: s(24),
              backgroundColor: CARD,
              paddingHorizontal: s(18),
              paddingTop: s(18),
              paddingBottom: s(16),
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Image source={BOLT} contentFit="contain" style={{ width: s(16), height: s(20) }} />
              <Text style={[styles.proTitle, { fontSize: s(16), lineHeight: s(20), marginLeft: s(8) }]}>
                {pro ? t('profile.proName', { plan: profile.plan }) : t('profile.goPro')}
              </Text>
            </View>
            <Text style={[styles.proBody, { fontSize: s(13), lineHeight: s(18), marginTop: s(8) }]}>
              {pro ? t('profile.proActive') : t('profile.goProBody')}
            </Text>
            <View style={{ marginTop: s(16), flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[styles.proPrice, { flex: 1, fontSize: s(13), lineHeight: s(17), marginRight: s(10) }]}>
                {pro
                  ? t('profile.renews', { date: '12 Sep 2027', price: profile.plan === 'Monthly' ? '$9.25' : '$49.99' })
                  : t('profile.fromPrice')}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={pro ? t('profile.manage') : t('profile.seePro')}
                onPress={() => router.push(pro ? '/billing' : '/paywall')}
                style={{
                  width: s(129),
                  height: s(40),
                  borderRadius: s(20),
                  backgroundColor: CREAM,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={[styles.seePro, { fontSize: s(14), lineHeight: s(18) }]}>{pro ? t('profile.manage') : t('profile.seePro')}</Text>
              </Pressable>
            </View>
          </View>

          <Text style={[styles.section, { fontSize: s(16), lineHeight: s(20), marginTop: s(26), marginLeft: s(24), marginBottom: s(14) }]}>
            {t('profile.account')}
          </Text>
          <View
            style={{
              marginHorizontal: s(24),
              borderRadius: s(18),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: HAIRLINE,
              overflow: 'hidden',
            }}>
            {rows.map((row, index) => (
              <Pressable
                key={row.label}
                accessibilityRole="button"
                accessibilityLabel={row.label}
                onPress={() => {
                  if (row.href === '/logout') setLogout(true);
                  else router.push(row.href);
                }}
                style={{
                  height: s(52),
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: s(16),
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: HAIRLINE,
                }}>
                <Image
                  source={row.icon}
                  contentFit="contain"
                  tintColor={row.danger ? undefined : ICON}
                  style={{ width: s(20), height: s(20) }}
                />
                <Text
                  style={[
                    styles.rowLabel,
                    { flex: 1, fontSize: s(14), lineHeight: s(18), marginLeft: s(12), color: row.danger ? LOGOUT_RED : palette.text },
                  ]}
                  numberOfLines={1}>
                  {row.label}
                </Text>
                {row.proBadge ? (
                  <View
                    style={{
                      height: s(22),
                      borderRadius: s(11),
                      paddingHorizontal: s(8),
                      marginRight: s(8),
                      backgroundColor: CARD,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: s(4),
                    }}>
                    <Image source={BOLT} contentFit="contain" style={{ width: s(8), height: s(11) }} />
                    <Text style={[{ fontFamily: sf.semibold, fontWeight: '400', fontSize: s(11), color: palette.white }, androidPillText]}>
                      {t('common.pro')}
                    </Text>
                  </View>
                ) : row.value ? (
                  <Text style={[styles.rowValue, { fontSize: s(14), lineHeight: s(18), marginRight: s(8) }]}>{row.value}</Text>
                ) : null}
                <Image
                  source={CHEVRON}
                  contentFit="contain"
                  tintColor={CHEVRON_COLOR}
                  style={{ width: s(8), height: s(13) }}
                />
              </Pressable>
            ))}
          </View>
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

function Stat({ scale, value, label }: { scale: number; value: string; label: string }) {
  const s = (value: number) => value * scale;
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={[styles.statValue, { fontSize: s(20), lineHeight: s(24) }]}>{value}</Text>
      <Text style={[styles.statLabel, { fontSize: s(12), lineHeight: s(16), marginTop: s(2) }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  pageTitle: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  name: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  meta: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.textSubtle,
  },
  editLabel: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.text,
  },
  statValue: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  statLabel: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
  proTitle: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  proBody: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#D5D5D5',
  },
  proPrice: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#F3F3F2',
  },
  seePro: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  section: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  rowLabel: {
    fontFamily: sf.regular,
    fontWeight: '400',
  },
  rowValue: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
});
