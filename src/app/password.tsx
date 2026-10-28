import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from '@/components/sharp-image';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { Check, FieldLabel, GREEN, NOTE, RING, SettingsHeader, SavedButton, TextField } from '@/components/settings/ui';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';

const LOCK = require('@/assets/images/login/lock.png');
const EYE = require('@/assets/images/login/eye.png');
const EYE_OFF = require('@/assets/images/login/eye-off.png');

const RULES = [
  { id: 'length', label: 'auth.ruleLength', test: (value: string) => value.length >= 8 },
  { id: 'number', label: 'auth.ruleNumber', test: (value: string) => /\d/.test(value) },
  { id: 'upper', label: 'auth.ruleUpper', test: (value: string) => /[A-Z]/.test(value) },
] as const;

export default function PasswordScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [hidden, setHidden] = useState({ current: true, next: true, confirm: true });
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (!confirmed) return;
    const timer = setTimeout(() => goBack('/settings'), 700);
    return () => clearTimeout(timer);
  }, [confirmed]);

  const update = () => {
    if (confirmed) return;
    if (!current.trim()) {
      setError(t('password.needCurrent'));
      return;
    }
    if (RULES.some((rule) => !rule.test(next))) {
      setError(t('password.rules'));
      return;
    }
    if (next !== confirm) {
      setError(t('password.mismatch'));
      return;
    }
    setError('');
    setConfirmed(true);
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <SettingsHeader title={t('password.title')} scale={scale} top={Math.max(insets.top + s(8), s(36))} below={s(CONTENT_GAP)} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: s(24) }}>
          <View style={{ marginTop: s(8), marginHorizontal: s(26) }}>
            <FieldLabel scale={scale}>{t('password.current')}</FieldLabel>
            <SecretField
              scale={scale}
              value={current}
              onChangeText={setCurrent}
              placeholder={t('password.yours')}
              hidden={hidden.current}
              onToggle={() => setHidden((state) => ({ ...state, current: !state.current }))}
            />
          </View>

          <View style={{ marginTop: s(22), marginHorizontal: s(26) }}>
            <FieldLabel scale={scale}>{t('password.next')}</FieldLabel>
            <SecretField
              scale={scale}
              value={next}
              onChangeText={setNext}
              placeholder={t('password.create')}
              hidden={hidden.next}
              onToggle={() => setHidden((state) => ({ ...state, next: !state.next }))}
            />
            <View style={{ marginTop: s(12), gap: s(8) }}>
              {RULES.map((rule) => {
                const met = rule.test(next);
                return (
                  <View
                    key={rule.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: s(8),
                      ...(Platform.OS === 'android' ? { alignSelf: 'stretch' as const } : null),
                    }}>
                    <View
                      style={{
                        width: s(16),
                        height: s(16),
                        borderRadius: s(8),
                        backgroundColor: met ? GREEN : palette.white,
                        borderWidth: met ? 0 : 1.5,
                        borderColor: RING,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      {met ? <Check size={s(7)} color={palette.white} /> : null}
                    </View>
                    <Text
                      numberOfLines={Platform.OS === 'android' ? 1 : undefined}
                      style={[
                        styles.rule,
                        {
                          fontSize: s(13),
                          lineHeight: s(17),
                          color: met ? palette.text : '#8A8A8A',
                          ...(Platform.OS === 'android' ? { flexShrink: 0, includeFontPadding: false } : null),
                        },
                      ]}>
                      {t(rule.label)}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={{ marginTop: s(22), marginHorizontal: s(26) }}>
            <FieldLabel scale={scale}>{t('password.confirm')}</FieldLabel>
            <SecretField
              scale={scale}
              value={confirm}
              onChangeText={setConfirm}
              placeholder={t('password.again')}
              hidden={hidden.confirm}
              onToggle={() => setHidden((state) => ({ ...state, confirm: !state.confirm }))}
            />
          </View>

          <Pressable accessibilityRole="link" onPress={() => router.push('/reset-password')} style={{ marginTop: s(18), alignItems: 'center' }}>
            <Text style={[styles.forgot, { fontSize: s(14), lineHeight: s(18) }]}>{t('password.forgot')}</Text>
          </Pressable>

          <View
            style={{
              marginTop: s(16),
              marginHorizontal: s(22),
              borderRadius: s(14),
              backgroundColor: NOTE,
              paddingHorizontal: s(14),
              paddingVertical: s(12),
            }}>
            <Text style={[styles.note, { fontSize: s(13), lineHeight: s(18) }]}>{t('password.note')}</Text>
          </View>
          {error ? (
            <Text style={[styles.error, { fontSize: s(12), lineHeight: s(16), marginTop: s(10), marginHorizontal: s(26) }]}>{error}</Text>
          ) : null}
        </ScrollView>
        <View style={{ paddingTop: s(16), paddingBottom: pinnedBottom(scale, insets.bottom), paddingHorizontal: s(40) }}>
          <SavedButton scale={scale} label={t('password.update')} confirmed={confirmed} onPress={update} />
        </View>
      </View>
    </View>
  );
}

function SecretField({
  scale,
  value,
  onChangeText,
  placeholder,
  hidden,
  onToggle,
}: {
  scale: number;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  hidden: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const s = (amount: number) => amount * scale;
  return (
    <TextField
      scale={scale}
      icon={LOCK}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      secureTextEntry={hidden}
      autoCapitalize="none"
      autoComplete="off"
      trailing={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hidden ? t('common.showPassword') : t('common.hidePassword')}
          hitSlop={8}
          onPress={onToggle}>
          <Image source={hidden ? EYE_OFF : EYE} contentFit="contain" style={{ width: s(22), height: s(22) }} />
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  rule: {
    fontFamily: sf.regular,
    fontWeight: '400',
  },
  forgot: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  note: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#2A2A2A',
  },
  error: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#D4585E',
  },
});
