import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { InboxHeader } from '@/components/inbox/screen-header';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { markAllNoticesRead, markNoticeRead, useNotices } from '@/lib/inbox';
import { goBack } from '@/lib/navigation';
import { useProfile } from '@/lib/profile';

const CHART = require('@/assets/images/product/chart.png');
const DOT = '#F4757C';
const MUTED = '#8A8A8A';
const TIME = '#A3A3A3';

type Group = 'new' | 'earlier';

const GROUPS: { id: Group; label: 'inbox.new' | 'inbox.earlier' }[] = [
  { id: 'new', label: 'inbox.new' },
  { id: 'earlier', label: 'inbox.earlier' },
];

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const notices = useNotices();
  const items = useProfile().plan === 'Free' ? [] : notices;
  const unread = items.filter((item) => item.unread).length;

  const open = (id: string) => {
    markNoticeRead(id);
    router.push({ pathname: '/results', params: { name: 'Wool Blazer' } });
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <InboxHeader
          title={t('inbox.title')}
          scale={scale}
          top={Math.max(insets.top + s(8), s(36))}
          onClose={() => goBack('/home')}
          onSettings={() => router.push('/alerts')}
        />
        <View
          style={{
            marginTop: s(16),
            marginBottom: s(CONTENT_GAP),
            marginLeft: s(25),
            marginRight: s(18),
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <Text style={[styles.mark, { fontSize: s(13), lineHeight: s(18) }]}>{t('inbox.unread', { count: unread })}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('inbox.markAll')}
            hitSlop={8}
            onPress={markAllNoticesRead}>
            <Text style={[styles.mark, { fontSize: s(13), lineHeight: s(18) }]}>{t('inbox.markAll')}</Text>
          </Pressable>
        </View>
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: s(10), paddingBottom: pinnedBottom(scale, insets.bottom) + s(28) }}>
          {items.length === 0 ? (
            <Text style={[styles.body, { fontSize: s(14), lineHeight: s(20), marginTop: s(48), marginHorizontal: s(32), textAlign: 'center' }]}>
              {t('inbox.empty')}
            </Text>
          ) : null}
          {GROUPS.map((group) => {
            const rows = items.filter((item) => item.group === group.id);
            if (rows.length === 0) return null;
            return (
              <View key={group.id} style={{ marginBottom: s(26) }}>
                <Text style={[styles.section, { fontSize: s(11), lineHeight: s(14), marginLeft: s(25), marginBottom: s(14) }]}>
                  {t(group.label)}
                </Text>
                <View style={{ paddingHorizontal: s(22), gap: s(8) }}>
                  {rows.map((item) => (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityLabel={t('inbox.dropped')}
                      onPress={() => open(item.id)}
                      style={{
                        height: s(70),
                        borderRadius: s(16),
                        backgroundColor: palette.white,
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingLeft: s(16),
                        paddingRight: s(28),
                      }}>
                      <Image
                        source={CHART}
                        contentFit="contain"
                        tintColor={palette.text}
                        accessible={false}
                        style={{ width: s(22), height: s(22) }}
                      />
                      <View style={{ flex: 1, marginLeft: s(12) }}>
                        <Text style={[styles.title, { fontSize: s(15), lineHeight: s(17) }]} numberOfLines={1}>
                          {t('inbox.dropped')}
                        </Text>
                        <Text style={[styles.body, { fontSize: s(13), lineHeight: s(16), marginTop: s(1) }]} numberOfLines={1}>
                          {t('inbox.body')}
                        </Text>
                        <Text style={[styles.time, { fontSize: s(12), lineHeight: s(15), marginTop: s(1) }]}>{t('inbox.hoursAgo')}</Text>
                      </View>
                      {item.unread ? (
                        <View
                          style={{
                            position: 'absolute',
                            top: s(12),
                            right: s(12),
                            width: s(10),
                            height: s(10),
                            borderRadius: s(5),
                            backgroundColor: DOT,
                          }}
                        />
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}
        </ScrollView>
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
  mark: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
  section: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: '#606060',
    letterSpacing: 0.4,
  },
  title: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  body: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
  time: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: TIME,
  },
});
