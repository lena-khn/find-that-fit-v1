import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from '@/components/sharp-image';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { HAIRLINE, SettingsHeader } from '@/components/settings/ui';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { useProfile } from '@/lib/profile';

const GOOGLE = require('@/assets/images/login/google.png');
const APPLE = require('@/assets/images/login/apple.png');

const DANGER = '#D4585E';

type Device = {
  id: string;
  name: string;
  detail: string;
  current?: boolean;
};

const DEVICES: Device[] = [
  { id: 'pixel', name: 'accounts.thisDevice', detail: 'accounts.activeNow', current: true },
  { id: 'iphone', name: 'accounts.otherDevice', detail: 'accounts.lastActive' },
];

export default function AccountsScreen() {
  const { t } = useTranslation();
  const profile = useProfile();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [google, setGoogle] = useState(true);
  const [apple, setApple] = useState(false);
  const [devices, setDevices] = useState(DEVICES);

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <SettingsHeader title={t('accounts.title')} scale={scale} top={Math.max(insets.top + s(8), s(36))} below={s(CONTENT_GAP)} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: pinnedBottom(scale, insets.bottom, 24) }}>
          <View
            style={{
              marginTop: s(8),
              marginHorizontal: s(24),
              borderRadius: s(16),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: HAIRLINE,
              overflow: 'hidden',
            }}>
            <AccountRow
              scale={scale}
              icon={GOOGLE}
              title={t('common.google')}
              detail={google ? t('accounts.used', { email: profile.email }) : t('accounts.notConnected')}
              action={google ? t('accounts.disconnect') : t('accounts.connect')}
              filled={!google}
              onPress={() => setGoogle((current) => !current)}
            />
            <AccountRow
              scale={scale}
              icon={APPLE}
              title={t('common.apple')}
              detail={apple ? t('accounts.used', { email: profile.email }) : t('accounts.notConnected')}
              action={apple ? t('accounts.disconnect') : t('accounts.connect')}
              filled={!apple}
              divider
              onPress={() => setApple((current) => !current)}
            />
          </View>
          <Text style={[styles.note, { fontSize: s(12), lineHeight: s(17), marginTop: s(12), marginHorizontal: s(26) }]}>
            {t('accounts.note')}
          </Text>

          <Text style={[styles.section, { fontSize: s(15), lineHeight: s(20), marginTop: s(26), marginLeft: s(26), marginBottom: s(12) }]}>
            {t('accounts.devices')}
          </Text>
          <View
            style={{
              marginHorizontal: s(24),
              borderRadius: s(16),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: HAIRLINE,
              overflow: 'hidden',
            }}>
            {devices.map((device, index) => {
              const name = t(device.name);
              const detail = t(device.detail);
              return (
              <View
                key={device.id}
                style={{
                  minHeight: s(58),
                  paddingHorizontal: s(16),
                  paddingVertical: s(12),
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: HAIRLINE,
                }}>
                <View style={{ flex: 1, marginRight: s(12) }}>
                  <Text style={[styles.device, { fontSize: s(15), lineHeight: s(20) }]}>{name}</Text>
                  <Text style={[styles.detail, { fontSize: s(13), lineHeight: s(17), marginTop: s(2) }]}>{detail}</Text>
                </View>
                {device.current ? null : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('accounts.signOutName', { name })}
                    hitSlop={8}
                    onPress={() => setDevices((current) => current.filter((item) => item.id !== device.id))}>
                    <Text style={[styles.signOut, { fontSize: s(14), lineHeight: s(18) }]}>{t('accounts.signOut')}</Text>
                  </Pressable>
                )}
              </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

function AccountRow({
  scale,
  icon,
  title,
  detail,
  action,
  filled,
  divider,
  onPress,
}: {
  scale: number;
  icon: number;
  title: string;
  detail: string;
  action: string;
  filled: boolean;
  divider?: boolean;
  onPress: () => void;
}) {
  const s = (value: number) => value * scale;
  return (
    <View
      style={{
        minHeight: s(64),
        paddingHorizontal: s(14),
        paddingVertical: s(12),
        flexDirection: 'row',
        alignItems: 'center',
        borderTopWidth: divider ? 1 : 0,
        borderTopColor: HAIRLINE,
      }}>
      <Image source={icon} contentFit="contain" style={{ width: s(22), height: s(22) }} />
      <View style={{ flex: 1, marginLeft: s(12), marginRight: s(10) }}>
        <Text style={[styles.account, { fontSize: s(15), lineHeight: s(20) }]}>{title}</Text>
        <Text style={[styles.detail, { fontSize: s(12), lineHeight: s(16), marginTop: s(2) }]} numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${action} ${title}`}
        onPress={onPress}
        style={{
          height: s(32),
          paddingHorizontal: s(14),
          borderRadius: s(16),
          backgroundColor: filled ? '#2A2A2A' : palette.white,
          borderWidth: filled ? 0 : 1,
          borderColor: '#D0D0D0',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Text style={[styles.action, { fontSize: s(13), lineHeight: s(16), color: filled ? palette.white : palette.text }]}>{action}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  account: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  detail: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  note: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  section: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  device: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  signOut: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: DANGER,
  },
  action: {
    fontFamily: sf.medium,
    fontWeight: '400',
  },
});
