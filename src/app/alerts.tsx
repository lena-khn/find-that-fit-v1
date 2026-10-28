import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SaveToast } from '@/components/collections/save-toast';
import { ProBanner } from '@/components/pro-banner';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack } from '@/lib/navigation';
import { getProfile, hydrateProfile, saveProfile, useProfile } from '@/lib/profile';

const BACK = require('@/assets/images/product/back.png');
const BELL = require('@/assets/images/home/bell.png');

const HAIRLINE = '#EAEAEA';
const GREEN = '#60BA6A';

export default function AlertsScreen() {
  const { t } = useTranslation();
  const profile = useProfile();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    void hydrateProfile();
  }, []);

  const toggle = () => {
    const next = !profile.pushEnabled;
    saveProfile({ ...getProfile(), pushEnabled: next });
    setToast(next ? t('alerts.on') : t('alerts.off'));
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <View style={{ marginTop: Math.max(insets.top + s(8), s(36)), height: s(34), justifyContent: 'center' }}>
          <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{t('alerts.title')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={10}
            onPress={() => goBack('/profile')}
            style={{ position: 'absolute', left: s(16), width: s(28), height: s(28), justifyContent: 'center' }}>
            <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
          </Pressable>
        </View>

        <View
          style={{
            marginTop: s(22),
            marginHorizontal: s(22),
            minHeight: s(72),
            borderRadius: s(18),
            backgroundColor: palette.white,
            borderWidth: 1,
            borderColor: HAIRLINE,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: s(16),
            paddingVertical: s(14),
          }}>
          <Image source={BELL} contentFit="contain" tintColor="#2A2A2A" style={{ width: s(20), height: s(20) }} />
          <View style={{ flex: 1, marginLeft: s(12), marginRight: s(12) }}>
            <Text style={[styles.rowTitle, { fontSize: s(15), lineHeight: s(19) }]}>{t('alerts.push')}</Text>
            <Text style={[styles.rowBody, { fontSize: s(12), lineHeight: s(16), marginTop: s(2) }]}>
              {t('alerts.master')}
            </Text>
          </View>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel={t('alerts.push')}
            accessibilityState={{ checked: profile.pushEnabled }}
            onPress={toggle}
            style={{
              width: s(56),
              height: s(32),
              borderRadius: s(16),
              backgroundColor: profile.pushEnabled ? GREEN : '#D5D5D5',
              justifyContent: 'center',
              paddingHorizontal: s(3),
            }}>
            <View
              style={{
                width: s(26),
                height: s(26),
                borderRadius: s(13),
                backgroundColor: palette.white,
                alignSelf: profile.pushEnabled ? 'flex-end' : 'flex-start',
              }}
            />
          </Pressable>
        </View>

        <ProBanner
          scale={scale}
          marginTop={s(16)}
          marginHorizontal={s(22)}
          label={t('alerts.unlock')}
          action={t('common.goPro')}
          underline
          accessibilityLabel={t('common.goPro')}
          onPress={() => router.push('/paywall')}
        />

        {toast ? (
          <SaveToast
            key={toast}
            message={toast}
            top={insets.top + s(12)}
            scale={scale}
            onDismiss={() => setToast(null)}
          />
        ) : null}
      </View>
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
  rowTitle: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  rowBody: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
});
