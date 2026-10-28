import { Image } from '@/components/sharp-image';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { centeredInput } from '@/lib/input-text';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import i18n from '@/i18n';
import { COUNTRIES, currencyLabel, localizedCountryName, type Country } from '@/lib/countries';
import { goBack } from '@/lib/navigation';
import { getProfile, hydrateProfile, saveProfile, useProfile } from '@/lib/profile';

const BACK = require('@/assets/images/product/back.png');
const SEARCH = require('@/assets/images/inbox/search.png');

const HAIRLINE = '#EAEAEA';
const PLACEHOLDER = '#B0B0B0';
const GREEN = '#60BA6A';
const NOTE = '#E6E5E2';

const webInput = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

export default function RegionScreen() {
  const { t, i18n: translation } = useTranslation();
  const profile = useProfile();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(profile.region);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    void hydrateProfile();
  }, []);

  useEffect(() => {
    setSelected((current) => current || profile.region);
  }, [profile.region]);

  useEffect(() => {
    if (!confirmed) return;
    const timer = setTimeout(() => goBack('/edit-profile'), 700);
    return () => clearTimeout(timer);
  }, [confirmed]);

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    const language = i18n.language;
    const matches = COUNTRIES.filter((country) => {
      if (!term) return true;
      const localized = localizedCountryName(country.name, language).toLowerCase();
      return (
        country.name.toLowerCase().includes(term) ||
        localized.includes(term) ||
        country.code.toLowerCase().includes(term) ||
        country.symbol.toLowerCase().includes(term)
      );
    });
    if (term) return matches;
    const current = matches.find((country) => country.name === selected);
    if (!current) return matches;
    return [current, ...matches.filter((country) => country.name !== selected)];
  }, [query, selected, translation.language]);

  const onSave = () => {
    if (confirmed) return;
    const country = COUNTRIES.find((item) => item.name === selected);
    if (!country) return;
    const latest = getProfile();
    saveProfile({
      ...latest,
      region: country.name,
      currencyCode: country.code,
      currencySymbol: country.symbol,
    });
    setConfirmed(true);
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <View style={{ marginTop: Math.max(insets.top + s(8), s(36)), height: s(34), justifyContent: 'center' }}>
          <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{t('region.title')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={10}
            onPress={() => goBack('/edit-profile')}
            style={{ position: 'absolute', left: s(16), width: s(28), height: s(28), justifyContent: 'center' }}>
            <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
          </Pressable>
        </View>

        <View
          style={{
            marginTop: s(16),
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
            placeholder={t('region.search')}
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
            {t('region.note')}
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: s(51) + pinnedBottom(scale, insets.bottom) + s(CONTENT_GAP),
          }}>
          {rows.length === 0 ? (
            <Text style={[styles.empty, { fontSize: s(14), lineHeight: s(20), marginHorizontal: s(28), marginTop: s(8) }]}>
              {t('region.empty')}
            </Text>
          ) : (
            <View
              style={{
                marginHorizontal: s(26),
                borderRadius: s(18),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: HAIRLINE,
                overflow: 'hidden',
              }}>
              {rows.map((country, index) => (
                <CountryRow
                  key={country.name}
                  country={country}
                  selected={country.name === selected}
                  divider={index < rows.length - 1}
                  scale={scale}
                  onPress={() => setSelected(country.name)}
                />
              ))}
            </View>
          )}
        </ScrollView>

        <View style={{ paddingTop: s(16), paddingBottom: pinnedBottom(scale, insets.bottom), paddingHorizontal: s(26) }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={confirmed ? t('common.saved') : t('common.save')}
            onPress={onSave}
            style={{
              height: s(51),
              borderRadius: s(26),
              backgroundColor: palette.text,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: s(8),
            }}>
            <Text style={[styles.save, { fontSize: s(16), lineHeight: s(20) }]}>{confirmed ? t('common.saved') : t('common.save')}</Text>
            {confirmed ? (
              <View
                style={{
                  width: s(18),
                  height: s(18),
                  borderRadius: s(9),
                  backgroundColor: GREEN,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Check size={s(8)} color={palette.white} />
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function CountryRow({
  country,
  selected,
  divider,
  scale,
  onPress,
}: {
  country: Country;
  selected: boolean;
  divider: boolean;
  scale: number;
  onPress: () => void;
}) {
  const { i18n: translation } = useTranslation();
  const s = (value: number) => value * scale;
  const name = localizedCountryName(country.name, translation.language);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${name}, ${currencyLabel(country)}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        height: s(62),
        paddingHorizontal: s(16),
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: divider ? 1 : 0,
        borderBottomColor: HAIRLINE,
      }}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.country, { fontSize: s(15), lineHeight: s(19) }]} numberOfLines={1}>
          {name}
        </Text>
        <Text style={[styles.currency, { fontSize: s(13), lineHeight: s(17), marginTop: s(2) }]} numberOfLines={1}>
          {currencyLabel(country)}
        </Text>
      </View>
      <View
        style={{
          width: s(24),
          height: s(24),
          borderRadius: s(12),
          borderWidth: selected ? 0 : 1.5,
          borderColor: '#C8C8C8',
          backgroundColor: selected ? GREEN : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {selected ? <Check size={s(10)} color={palette.white} /> : null}
      </View>
    </Pressable>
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
  input: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
    padding: 0,
  },
  note: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.textSubtle,
  },
  empty: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.textSubtle,
  },
  country: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  currency: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  save: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
});
