import { Image } from '@/components/sharp-image';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Check, SettingsHeader } from '@/components/settings/ui';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { requestLogoutConfirm } from '@/lib/logout-confirm';
import { goBack, leaveToWelcome } from '@/lib/navigation';
import { centeredInput } from '@/lib/input-text';
import { CONTENT_GAP, pinnedBottom, pinnedTop } from '@/lib/screen-gap';

const WARN = require('@/assets/images/profile/warn.png');

const DANGER = '#D4585E';
const BANNER = '#F2E3E0';
const HAIRLINE = '#EAEAEA';
const MUTED = '#8A8A8A';
const X_FILL = '#F4757C';
const X_MARK = '#2A2A2A';
const GREEN = '#60BA6A';
const RING = '#D3D3D3';
const FIELD = '#EBEBEB';
const FIELD_ON = '#F9B2B5';
const DISABLED = '#D2D2CF';
const DISABLED_TEXT = '#6A6A68';
const PLACEHOLDER = '#B0B0B0';
const CONFIRM = 'DELETE';

const LOSSES = ['deleteAccount.loseCollections', 'deleteAccount.loseHistory', 'deleteAccount.losePro'] as const;

const REASONS = [
  { id: 'quiet', label: 'deleteAccount.reasonQuiet' },
  { id: 'match', label: 'deleteAccount.reasonMatch' },
  { id: 'price', label: 'deleteAccount.reasonPrice' },
  { id: 'use', label: 'deleteAccount.reasonUse' },
  { id: 'other', label: 'deleteAccount.reasonOther' },
] as const;

type ReasonId = (typeof REASONS)[number]['id'];

export default function DeleteAccountScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [reason, setReason] = useState<ReasonId>('quiet');
  const [typed, setTyped] = useState('');
  const ready = typed === CONFIRM;

  const leave = () => {
    goBack('/settings');
  };

  const openLogout = () => {
    requestLogoutConfirm();
    goBack('/settings');
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={{ width: column, flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SettingsHeader title={t('deleteAccount.title')} scale={scale} top={pinnedTop(scale, insets.top)} below={s(CONTENT_GAP)} />
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: s(16) }}>
          <View
            style={{
              marginTop: s(6),
              marginHorizontal: s(24),
              borderRadius: s(16),
              backgroundColor: BANNER,
              paddingHorizontal: s(14),
              paddingVertical: s(12),
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: s(10),
            }}>
            <Image source={WARN} contentFit="contain" accessible={false} style={{ width: s(18), height: s(16), marginTop: s(2) }} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.warnTitle, { fontSize: s(14), lineHeight: s(18) }]}>{t('deleteAccount.warning')}</Text>
              <Text style={[styles.warnBody, { fontSize: s(13), lineHeight: s(18), marginTop: s(2) }]}>{t('deleteAccount.warningBody')}</Text>
            </View>
          </View>

          <Text style={[styles.section, { fontSize: s(15), lineHeight: s(20), marginTop: s(22), marginLeft: s(24), marginBottom: s(8) }]}>
            {t('deleteAccount.lose')}
          </Text>
          <View style={[styles.card, { marginHorizontal: s(24), borderRadius: s(16) }]}>
            {LOSSES.map((key, index) => (
              <View
                key={key}
                style={{
                  minHeight: s(44),
                  paddingHorizontal: s(14),
                  paddingVertical: s(10),
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: s(10),
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: HAIRLINE,
                }}>
                <View
                  style={{
                    width: s(18),
                    height: s(18),
                    borderRadius: s(9),
                    backgroundColor: X_FILL,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={[styles.mark, { fontSize: s(12), lineHeight: s(14) }]}>×</Text>
                </View>
                <Text style={[styles.row, { flex: 1, fontSize: s(14), lineHeight: s(18) }]}>{t(key)}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.section, { fontSize: s(15), lineHeight: s(20), marginTop: s(22), marginLeft: s(24), marginBottom: s(8) }]}>
            {t('deleteAccount.why')}
          </Text>
          <View style={[styles.card, { marginHorizontal: s(24), borderRadius: s(16) }]}>
            {REASONS.map((item, index) => {
              const selected = reason === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected, selected }}
                  accessibilityLabel={t(item.label)}
                  onPress={() => setReason(item.id)}
                  style={{
                    minHeight: s(52),
                    paddingHorizontal: s(16),
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderTopWidth: index === 0 ? 0 : 1,
                    borderTopColor: HAIRLINE,
                  }}>
                  <Text style={[styles.row, { flex: 1, fontSize: s(15), lineHeight: s(20), marginRight: s(12) }]}>{t(item.label)}</Text>
                  {selected ? (
                    <View
                      style={{
                        width: s(22),
                        height: s(22),
                        borderRadius: s(11),
                        backgroundColor: GREEN,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <Check size={s(10)} color={palette.white} />
                    </View>
                  ) : (
                    <View
                      style={{
                        width: s(22),
                        height: s(22),
                        borderRadius: s(11),
                        borderWidth: 1.5,
                        borderColor: RING,
                      }}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.section, { fontSize: s(15), lineHeight: s(20), marginTop: s(22), marginLeft: s(24), marginBottom: s(8) }]}>
            {t('deleteAccount.type')}
          </Text>
          <TextInput
            value={typed}
            onChangeText={setTyped}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder={t('deleteAccount.placeholder')}
            placeholderTextColor={PLACEHOLDER}
            accessibilityLabel={t('deleteAccount.type')}
            style={[
              styles.input,
              centeredInput,
              {
                marginHorizontal: s(24),
                height: s(51),
                borderRadius: s(16),
                paddingHorizontal: s(16),
                fontSize: s(15),
                borderColor: ready ? FIELD_ON : FIELD,
              },
            ]}
          />

          <Text style={[styles.note, { fontSize: s(13), lineHeight: s(18), marginTop: s(14), marginHorizontal: s(24) }]}>
            {t('deleteAccount.break')}{' '}
            <Text style={styles.noteLink} onPress={openLogout}>
              {t('deleteAccount.instead')}
            </Text>
            {' '}
            {t('deleteAccount.breakRest')}
          </Text>
        </ScrollView>

        <View style={{ paddingTop: s(16), paddingBottom: pinnedBottom(scale, insets.bottom), paddingHorizontal: s(40), gap: s(8) }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('deleteAccount.confirm')}
            accessibilityState={{ disabled: !ready }}
            disabled={!ready}
            onPress={leaveToWelcome}
            style={({ pressed }) => [
              styles.action,
              {
                height: s(51),
                borderRadius: s(26),
                backgroundColor: ready ? DANGER : DISABLED,
              },
              pressed && ready && styles.pressed,
            ]}>
            <Text style={[styles.actionLabel, { fontSize: s(16), lineHeight: s(20), color: ready ? palette.white : DISABLED_TEXT }]}>
              {t('deleteAccount.confirm')}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('deleteAccount.cancel')}
            onPress={leave}
            style={({ pressed }) => [
              styles.action,
              {
                height: s(51),
                borderRadius: s(26),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: '#E4E4E4',
              },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.cancel, { fontSize: s(16), lineHeight: s(20) }]}>{t('deleteAccount.cancel')}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  warnTitle: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: DANGER,
  },
  warnBody: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8E5A5C',
  },
  section: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  card: {
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: HAIRLINE,
    overflow: 'hidden',
  },
  row: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  mark: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: X_MARK,
  },
  input: {
    backgroundColor: palette.white,
    borderWidth: 1,
    fontFamily: sf.regular,
    color: palette.text,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as unknown as undefined } : null),
  },
  note: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
  noteLink: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
  },
  cancel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  pressed: {
    opacity: 0.86,
  },
});
