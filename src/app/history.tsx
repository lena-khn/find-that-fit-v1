import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { InboxHeader } from '@/components/inbox/screen-header';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { centeredInput } from '@/lib/input-text';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { clearHistoryItems, deleteHistoryItem, useHistoryItems, type HistoryGroup, type HistoryItem } from '@/lib/history-items';
import { clearRemoteSearches, deleteRemoteSearch } from '@/lib/account-data';
import { clearRecentSearches, removeRecentSearch } from '@/lib/recent-searches';
import { goBack } from '@/lib/navigation';
import { setSearchPhoto } from '@/lib/search-photo';

const SEARCH = require('@/assets/images/inbox/search.png');
const TRASH = require('@/assets/images/product/trash.png');
const HANDLE = require('@/assets/images/product/handle.png');
const HISTORY = require('@/assets/images/home/history.png');
const THUMB = require('@/assets/images/home/recent-y2k.png');

function HistoryThumb({ uri, size, radius }: { uri?: string; size: number; radius: number }) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        contentFit="cover"
        accessible={false}
        pointerEvents="none"
        style={{ width: size, height: size, borderRadius: radius, backgroundColor: '#C3C3C3' }}
      />
    );
  }
  return (
    <Image
      source={THUMB}
      contentFit="cover"
      accessible={false}
      pointerEvents="none"
      style={{ width: size, height: size, borderRadius: radius }}
    />
  );
}

const HAIRLINE = '#EAEAEA';
const MUTED = '#8A8A8A';
const TIME = '#A3A3A3';
const DELETE = '#D4585E';
const PLACEHOLDER = '#B0B0B0';

const GROUPS: { id: HistoryGroup; label: 'history.today' | 'history.yesterday' | 'history.week' }[] = [
  { id: 'today', label: 'history.today' },
  { id: 'yesterday', label: 'history.yesterday' },
  { id: 'week', label: 'history.week' },
];

const webInput = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null

export default function HistoryScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const items = useHistoryItems();
  const [query, setQuery] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const { clear } = useLocalSearchParams<{ clear?: string }>();

  useEffect(() => {
    if (clear === '1') setClearing(true);
  }, [clear]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) => item.title.toLowerCase().includes(needle));
  }, [items, query]);

  const open = (item: HistoryItem) => {
    if (item.photoUri) setSearchPhoto(item.photoUri);
    router.push({ pathname: '/results', params: { name: item.title } });
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <InboxHeader
          title={t('history.title')}
          scale={scale}
          top={Math.max(insets.top + s(8), s(36))}
          onClose={() => goBack('/home')}
          actionLabel={t('history.clearAll')}
          actionColor={DELETE}
          onAction={() => setClearing(true)}
        />
        <View
          style={{
            marginTop: s(12),
            marginHorizontal: s(26),
            height: s(49),
            borderRadius: s(16),
            backgroundColor: palette.white,
            borderWidth: 1,
            borderColor: HAIRLINE,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: s(16),
            marginBottom: s(CONTENT_GAP),
          }}>
          <Image source={SEARCH} contentFit="contain" style={{ width: s(18), height: s(18) }} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('history.search')}
            placeholderTextColor={PLACEHOLDER}
            autoCorrect={false}
            autoCapitalize="none"
            underlineColorAndroid="transparent"
            style={[styles.input, centeredInput, { flex: 1, marginLeft: s(10), fontSize: s(15) }, webInput]}
          />
        </View>
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: s(16), paddingBottom: pinnedBottom(scale, insets.bottom) + s(28) }}>
          {visible.length === 0 ? (
            <Text style={[styles.empty, { fontSize: s(14), lineHeight: s(20), marginTop: s(8), marginHorizontal: s(28) }]}>
              {items.length === 0 ? t('history.empty') : t('history.none')}
            </Text>
          ) : (
            GROUPS.map((group) => {
              const rows = visible.filter((item) => item.group === group.id);
              if (rows.length === 0) return null;
              return (
                <View key={group.id} style={{ marginBottom: s(26) }}>
                  <Text style={[styles.section, { fontSize: s(11), lineHeight: s(14), marginLeft: s(25), marginBottom: s(14) }]}>
                    {t(group.label)}
                  </Text>
                  <View style={{ paddingHorizontal: s(22), gap: s(8) }}>
                    {rows.map((item) => (
                      <View
                        key={item.id}
                        style={{
                          height: s(70),
                          borderRadius: s(16),
                          backgroundColor: palette.white,
                          flexDirection: 'row',
                          alignItems: 'center',
                          paddingLeft: s(10),
                          paddingRight: s(14),
                        }}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${item.title}, ${item.count === 1 ? t('history.item', { count: item.count }) : t('history.items', { count: item.count })}`}
                          onPress={() => open(item)}
                          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: s(16) }}
                        />
                        <HistoryThumb uri={item.photoUri} size={s(54)} radius={s(12)} />
                        <View pointerEvents="none" style={{ flex: 1, marginLeft: s(12), marginRight: s(8) }}>
                          <Text style={[styles.title, { fontSize: s(15), lineHeight: s(18) }]} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={[styles.count, { fontSize: s(12), lineHeight: s(16), marginTop: s(2) }]}>
                            {item.count === 1 ? t('history.item', { count: item.count }) : t('history.items', { count: item.count })}
                          </Text>
                          <Text style={[styles.time, { fontSize: s(12), lineHeight: s(16) }]}>
                            {item.fresh ? t('history.justNow') : t('history.hoursAgo')}
                          </Text>
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t('history.deleteName', { name: item.title })}
                          hitSlop={8}
                          onPress={() => setPendingId(item.id)}
                          style={{ width: s(28), height: s(28), alignItems: 'center', justifyContent: 'center' }}>
                          <Image source={TRASH} contentFit="contain" style={{ width: s(16), height: s(16) }} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </View>

      <ClearSheet
        visible={clearing}
        scale={scale}
        width={column}
        bottom={Math.max(s(16), insets.bottom)}
        onCancel={() => setClearing(false)}
        onClear={() => {
          clearHistoryItems();
          clearRecentSearches();
          void clearRemoteSearches();
          setClearing(false);
        }}
      />

      <DeleteSheet
        visible={pendingId != null}
        scale={scale}
        width={column}
        bottom={Math.max(s(16), insets.bottom)}
        onCancel={() => setPendingId(null)}
        onDelete={() => {
          if (pendingId) {
            deleteHistoryItem(pendingId);
            removeRecentSearch(pendingId);
            void deleteRemoteSearch(pendingId);
          }
          setPendingId(null);
        }}
      />
    </View>
  );
}

function ClearSheet({
  visible,
  scale,
  width,
  bottom,
  onCancel,
  onClear,
}: {
  visible: boolean;
  scale: number;
  width: number;
  bottom: number;
  onCancel: () => void;
  onClear: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <Modal visible={visible} onRequestClose={onCancel} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlayHost}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.dismiss')} onPress={onCancel} style={styles.overlay} />
        <View style={[styles.sheet, { width, borderTopLeftRadius: s(50), borderTopRightRadius: s(50), paddingBottom: bottom + s(20) }]}>
          <View style={{ alignItems: 'center', paddingTop: s(20) }}>
            <Image source={HANDLE} contentFit="fill" style={{ width: s(85), height: s(5) }} />
          </View>
          <View style={{ alignItems: 'center', marginTop: s(32) }}>
            <Image source={HISTORY} contentFit="contain" tintColor={DELETE} style={{ width: s(48), height: s(48) }} />
          </View>
          <Text style={[styles.confirmTitle, { fontSize: s(20), lineHeight: s(26), marginTop: s(24) }]}>{t('history.clearTitle')}</Text>
          <Text style={[styles.confirmBody, { fontSize: s(14), lineHeight: s(20), marginTop: s(14), marginHorizontal: s(36) }]}>
            {t('history.clearBody')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('history.clear')}
            onPress={onClear}
            style={{
              marginTop: s(28),
              marginHorizontal: s(41),
              height: s(51),
              borderRadius: s(26),
              backgroundColor: DELETE,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.deleteLabel, { fontSize: s(16), lineHeight: s(20) }]}>{t('history.clear')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.cancel')}
            onPress={onCancel}
            style={{
              marginTop: s(12),
              marginHorizontal: s(41),
              height: s(51),
              borderRadius: s(26),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: '#E4E4E4',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.cancel, { fontSize: s(16), lineHeight: s(20) }]}>{t('common.cancel')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function DeleteSheet({
  visible,
  scale,
  width,
  bottom,
  onCancel,
  onDelete,
}: {
  visible: boolean;
  scale: number;
  width: number;
  bottom: number;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <Modal visible={visible} onRequestClose={onCancel} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlayHost}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.dismiss')} onPress={onCancel} style={styles.overlay} />
        <View style={[styles.sheet, { width, borderTopLeftRadius: s(50), borderTopRightRadius: s(50), paddingBottom: bottom + s(20) }]}>
          <View style={{ alignItems: 'center', paddingTop: s(20) }}>
            <Image source={HANDLE} contentFit="fill" style={{ width: s(85), height: s(5) }} />
          </View>
          <Text style={[styles.confirmTitle, { fontSize: s(20), lineHeight: s(26), marginTop: s(28) }]}>{t('history.deleteTitle')}</Text>
          <Text style={[styles.confirmBody, { fontSize: s(14), lineHeight: s(18), marginTop: s(12) }]}>{t('history.sure')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('history.delete')}
            onPress={onDelete}
            style={{
              marginTop: s(32),
              marginHorizontal: s(41),
              height: s(51),
              borderRadius: s(26),
              backgroundColor: DELETE,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.deleteLabel, { fontSize: s(16), lineHeight: s(20) }]}>{t('history.delete')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.cancel')}
            onPress={onCancel}
            style={{
              marginTop: s(12),
              marginHorizontal: s(41),
              height: s(51),
              borderRadius: s(26),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: '#E4E4E4',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.cancel, { fontSize: s(16), lineHeight: s(20) }]}>{t('common.cancel')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  input: {
    padding: 0,
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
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
  count: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
  time: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: TIME,
  },
  empty: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
  overlayHost: {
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
  confirmTitle: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  confirmBody: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
  deleteLabel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  cancel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
});
