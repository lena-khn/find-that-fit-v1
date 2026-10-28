import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from '@/components/sharp-image';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { Check, GREEN, HAIRLINE, NOTE, PLACEHOLDER, RING, SettingsHeader, SavedButton, webInput } from '@/components/settings/ui';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { centeredInput } from '@/lib/input-text';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { LANGUAGES, normalizeLanguage } from '@/i18n/languages';
import { goBack } from '@/lib/navigation';
import { getProfile, hydrateProfile, saveProfile, useProfile } from '@/lib/profile';

const SEARCH = require('@/assets/images/inbox/search.png');

export default function LanguageScreen() {
  const { t } = useTranslation();
  const profile = useProfile();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(normalizeLanguage(profile.language));
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    void hydrateProfile().then(() => setSelected(normalizeLanguage(getProfile().language)));
  }, []);

  useEffect(() => {
    if (!confirmed) return;
    const timer = setTimeout(() => goBack('/settings'), 700);
    return () => clearTimeout(timer);
  }, [confirmed]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return LANGUAGES;
    return LANGUAGES.filter((item) => {
      const local = t(`languages.${item.code}`).toLowerCase();
      return item.name.toLowerCase().includes(needle) || item.native.toLowerCase().includes(needle) || local.includes(needle);
    });
  }, [query, t]);

  const save = () => {
    if (confirmed) return;
    saveProfile({ ...getProfile(), language: selected });
    setConfirmed(true);
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <SettingsHeader title={t('language.title')} scale={scale} top={Math.max(insets.top + s(8), s(36))} />
        <View
          style={{
            marginTop: s(22),
            marginHorizontal: s(26),
            height: s(49),
            borderRadius: s(16),
            backgroundColor: palette.white,
            borderWidth: 1,
            borderColor: HAIRLINE,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: s(16),
          }}>
          <Image source={SEARCH} contentFit="contain" style={{ width: s(18), height: s(18) }} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('language.search')}
            placeholderTextColor={PLACEHOLDER}
            autoCorrect={false}
            autoCapitalize="none"
            underlineColorAndroid="transparent"
            style={[styles.input, centeredInput, { flex: 1, marginLeft: s(10), fontSize: s(15) }, webInput]}
          />
        </View>
        <View
          style={{
            marginTop: s(14),
            marginHorizontal: s(22),
            borderRadius: s(14),
            backgroundColor: NOTE,
            paddingHorizontal: s(14),
            paddingVertical: s(12),
            marginBottom: s(CONTENT_GAP),
          }}>
          <Text style={[styles.note, { fontSize: s(13), lineHeight: s(18) }]}>
            {t('language.note')}
          </Text>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: s(CONTENT_GAP) }}>
          {rows.length === 0 ? (
            <Text style={[styles.empty, { fontSize: s(14), lineHeight: s(20), marginHorizontal: s(28) }]}>{t('language.empty')}</Text>
          ) : (
            <View
              style={{
                marginHorizontal: s(26),
                borderRadius: s(16),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: HAIRLINE,
                overflow: 'hidden',
              }}>
              {rows.map((item, index) => {
                const active = item.code === selected;
                return (
                  <Pressable
                    key={item.name}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={item.native}
                    onPress={() => setSelected(item.code)}
                    style={{
                      minHeight: s(62),
                      paddingHorizontal: s(16),
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderTopWidth: index === 0 ? 0 : 1,
                      borderTopColor: HAIRLINE,
                    }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.name, { fontSize: s(15), lineHeight: s(20) }]}>{t(`languages.${item.code}`)}</Text>
                      <Text style={[styles.native, { fontSize: s(13), lineHeight: s(17), marginTop: s(2) }]}>{item.native}</Text>
                    </View>
                    <View
                      style={{
                        width: s(24),
                        height: s(24),
                        borderRadius: s(12),
                        backgroundColor: active ? GREEN : palette.white,
                        borderWidth: active ? 0 : 1.5,
                        borderColor: RING,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      {active ? <Check size={s(10)} color={palette.white} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>
        <View style={{ paddingTop: s(16), paddingBottom: pinnedBottom(scale, insets.bottom), paddingHorizontal: s(40) }}>
          <SavedButton scale={scale} label={t('language.save')} confirmed={confirmed} onPress={save} />
        </View>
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
  input: {
    padding: 0,
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  note: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#2A2A2A',
  },
  name: {
    textAlign: 'left',
    writingDirection: 'ltr',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  native: {
    textAlign: 'left',
    writingDirection: 'ltr',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  empty: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
});
