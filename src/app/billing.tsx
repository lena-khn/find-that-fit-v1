import { Image } from '@/components/sharp-image';
import { router, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProBanner } from '@/components/pro-banner';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { clearItemAlerts } from '@/lib/alerts';
import { restoreFreeLibrary } from '@/lib/collections';
import { goBack, openPlanHome } from '@/lib/navigation';
import { getProfile, saveProfile, useProfile } from '@/lib/profile';
import { resetFreeQuota } from '@/lib/search-quota';

const BACK = require('@/assets/images/product/back.png');
const BOLT = require('@/assets/images/home/bolt.png');

const HAIRLINE = '#EAEAEA';
const CARD = '#2A2A2A';
const CREAM = '#F3F1EC';
const DANGER = '#D4585E';

const INCLUDES = ['plan.proSearch', 'billing.everyStore', 'billing.dropAlerts', 'billing.collections', 'billing.filters'] as const;

export default function BillingScreen() {
  const { t } = useTranslation();
  const profile = useProfile();
  const pro = profile.plan !== 'Free';
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const navigation = useNavigation();
  const [ending, setEnding] = useState(false);
  const [leaveHome, setLeaveHome] = useState(false);
  const renewPrice = profile.plan === 'Monthly' ? '$9.25' : '$49.99';

  useEffect(() => {
    if (!leaveHome || ending) return;
    const frame = requestAnimationFrame(() => {
      setLeaveHome(false);
      openPlanHome(navigation);
    });
    return () => cancelAnimationFrame(frame);
  }, [ending, leaveHome, navigation]);

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <View style={{ marginTop: Math.max(insets.top + s(8), s(36)), marginBottom: s(CONTENT_GAP), height: s(34), justifyContent: 'center' }}>
          <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{t('billing.title')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={10}
            onPress={() => goBack('/profile')}
            style={{ position: 'absolute', left: s(16), width: s(28), height: s(28), justifyContent: 'center' }}>
            <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: pinnedBottom(scale, insets.bottom, 24) }}>
          {pro ? (
            <>
              <Text style={[styles.section, { fontSize: s(16), lineHeight: s(20), marginTop: s(6), marginLeft: s(24) }]}>
                {t('billing.current')}
              </Text>
              <View
                style={{
                  marginTop: s(12),
                  marginHorizontal: s(22),
                  borderRadius: s(24),
                  backgroundColor: CARD,
                  paddingHorizontal: s(18),
                  paddingTop: s(18),
                  paddingBottom: s(16),
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Image source={BOLT} contentFit="contain" style={{ width: s(16), height: s(20) }} />
                  <Text style={[styles.upgrade, { fontSize: s(16), lineHeight: s(20), marginLeft: s(8) }]}>
                    {t('profile.proName', { plan: profile.plan })}
                  </Text>
                </View>
                <Text style={[styles.upgradeBody, { fontSize: s(13), lineHeight: s(18), marginTop: s(8) }]}>{t('profile.proActive')}</Text>
                <Text style={[styles.renews, { fontSize: s(13), lineHeight: s(17), marginTop: s(16) }]}>
                  {t('profile.renews', { date: '12 Sep 2027', price: renewPrice })}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('billing.end')}
                onPress={() => setEnding(true)}
                style={({ pressed }) => [
                  {
                    marginTop: s(16),
                    marginHorizontal: s(22),
                    height: s(51),
                    borderRadius: s(26),
                    borderWidth: 1,
                    borderColor: DANGER,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: palette.white,
                  },
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.end, { fontSize: s(16), lineHeight: s(20) }]}>{t('billing.end')}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <ProBanner
                scale={scale}
                marginTop={s(6)}
                marginHorizontal={s(22)}
                label={t('billing.left')}
                action={t('billing.freePlan')}
                trailing={<Text style={[styles.price, { fontSize: s(16), lineHeight: s(20) }]}>$0</Text>}
              />

              <View
                style={{
                  marginTop: s(16),
                  marginHorizontal: s(22),
                  borderRadius: s(24),
                  backgroundColor: CARD,
                  paddingHorizontal: s(16),
                  paddingTop: s(16),
                  paddingBottom: s(16),
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Image source={BOLT} contentFit="contain" style={{ width: s(14), height: s(18) }} />
                  <Text style={[styles.upgrade, { fontSize: s(16), lineHeight: s(20), marginLeft: s(8) }]}>{t('billing.upgrade')}</Text>
                </View>
                <Text style={[styles.upgradeBody, { fontSize: s(13), lineHeight: s(18), marginTop: s(8) }]}>{t('billing.upgradeBody')}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('billing.seePro')}
                  onPress={() => router.push('/paywall')}
                  style={{
                    marginTop: s(16),
                    height: s(48),
                    borderRadius: s(24),
                    backgroundColor: CREAM,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={[styles.see, { fontSize: s(18), lineHeight: s(22) }]}>{t('billing.seePro')}</Text>
                </Pressable>
              </View>
            </>
          )}

          <Text style={[styles.section, { fontSize: s(16), lineHeight: s(20), marginTop: s(22), marginLeft: s(24) }]}>
            {pro ? t('billing.yours') : t('billing.includes')}
          </Text>
          <View
            style={{
              marginTop: s(12),
              marginHorizontal: s(22),
              borderRadius: s(16),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: HAIRLINE,
              overflow: 'hidden',
            }}>
            {INCLUDES.map((item, index) => (
              <View
                key={`${item}-${index}`}
                style={{
                  minHeight: s(40),
                  paddingHorizontal: s(16),
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderBottomWidth: index < INCLUDES.length - 1 ? 1 : 0,
                  borderBottomColor: HAIRLINE,
                }}>
                <Check size={s(11)} color="#2A2A2A" />
                <Text style={[styles.include, { fontSize: s(14), lineHeight: s(18), marginLeft: s(12) }]}>
                  {t(item)}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
        <EndPlanSheet
          visible={ending}
          scale={scale}
          width={column}
          bottom={pinnedBottom(scale, insets.bottom)}
          onKeep={() => setEnding(false)}
          onEnd={() => {
            saveProfile({ ...getProfile(), plan: 'Free' });
            resetFreeQuota();
            clearItemAlerts();
            restoreFreeLibrary();
            setEnding(false);
            setLeaveHome(true);
          }}
        />
      </View>
    </View>
  );
}

function EndPlanSheet({
  visible,
  scale,
  width,
  bottom,
  onKeep,
  onEnd,
}: {
  visible: boolean;
  scale: number;
  width: number;
  bottom: number;
  onKeep: () => void;
  onEnd: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <Modal visible={visible} onRequestClose={onKeep} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.sheetHost}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('billing.keep')} onPress={onKeep} style={styles.overlay} />
        <View style={[styles.sheet, { width, borderTopLeftRadius: s(40), borderTopRightRadius: s(40), paddingBottom: bottom }]}>
          <View style={{ alignItems: 'center', paddingTop: s(16) }}>
            <Image source={require('@/assets/images/product/handle.png')} contentFit="fill" style={{ width: s(85), height: s(5) }} />
          </View>
          <Text style={[styles.sheetTitle, { fontSize: s(22), lineHeight: s(28), marginTop: s(28), marginHorizontal: s(28) }]}>
            {t('billing.endTitle')}
          </Text>
          <Text style={[styles.sheetBody, { fontSize: s(13), lineHeight: s(18), marginTop: s(10), marginHorizontal: s(36) }]}>
            {t('billing.endBody')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('billing.endConfirm')}
            onPress={onEnd}
            style={({ pressed }) => [
              styles.sheetButton,
              { marginTop: s(28), marginHorizontal: s(41), height: s(51), borderRadius: s(26), backgroundColor: DANGER },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.sheetConfirm, { fontSize: s(16), lineHeight: s(20) }]}>{t('billing.endConfirm')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('billing.keep')}
            onPress={onKeep}
            style={({ pressed }) => [
              styles.sheetButton,
              {
                marginTop: s(8),
                marginHorizontal: s(41),
                height: s(51),
                borderRadius: s(26),
                backgroundColor: palette.white,
              },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.sheetKeep, { fontSize: s(16), lineHeight: s(20) }]}>{t('billing.keep')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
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
        marginTop: -size * 0.08,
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
  price: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  upgrade: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  upgradeBody: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#E4E4E4',
  },
  see: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  section: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  include: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  renews: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#E4E4E4',
  },
  end: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: DANGER,
  },
  pressed: {
    opacity: 0.86,
  },
  sheetHost: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(70, 70, 70, 0.45)',
  },
  sheet: {
    backgroundColor: palette.white,
  },
  sheetTitle: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  sheetBody: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  sheetButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetConfirm: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  sheetKeep: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
});
