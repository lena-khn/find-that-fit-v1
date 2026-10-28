import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { endRecoverySession, isPasswordResetPending, updatePassword } from '@/lib/auth';
import { centeredInput } from '@/lib/input-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { isSupabaseConfigured } from '@/lib/supabase';

const INPUT_STROKE = '#EBEBEB';
const ERROR = '#D4585E';
const SUCCESS = '#60BA6A';
const INACTIVE = '#B5B5B5';
const RULE_RING = '#D0D0D0';

export default function ResetNewPasswordScreen() {
  const { t } = useTranslation();
  const { height, insets, scale, frameWidth } = usePhoneFrame();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [hidden, setHidden] = useState(true);
  const [confirmHidden, setConfirmHidden] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);

  const rules = {
    length: password.length >= 8,
    number: /\d/.test(password),
    upper: /[A-Z]/.test(password),
  };
  const passwordValid = rules.length && rules.number && rules.upper;

  const save = async () => {
    setSubmitted(true);
    setError('');
    if (busy.current || updated) return;
    busy.current = true;
    if (!passwordValid) {
      busy.current = false;
      setError(t('auth.passwordRules'));
      return;
    }
    if (password !== confirm) {
      busy.current = false;
      setError(t('password.mismatch'));
      return;
    }
    if (!isSupabaseConfigured()) {
      setUpdated(true);
      await new Promise((resolve) => setTimeout(resolve, 700));
      router.replace('/login');
      return;
    }
    if (!isPasswordResetPending()) {
      busy.current = false;
      setError(t('auth.couldNotContinue'));
      return;
    }
    setSaving(true);
    const result = await updatePassword(password);
    if (!result.ok) {
      busy.current = false;
      setSaving(false);
      setError(t('auth.couldNotContinue'));
      return;
    }
    setUpdated(true);
    setSaving(false);
    await new Promise((resolve) => setTimeout(resolve, 700));
    await endRecoverySession();
    router.replace('/login');
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            minHeight: height,
            alignItems: 'center',
            paddingLeft: insets.left,
            paddingRight: insets.right,
            paddingBottom: Math.max(24 * scale, pinnedBottom(scale, insets.bottom)),
          }}>
          <View style={{ width: '100%', maxWidth: frameWidth }}>
            <View
              style={[
                styles.header,
                {
                  marginTop: Math.max(49 * scale, insets.top + 8),
                  height: 20 * scale,
                  paddingHorizontal: 31 * scale,
                },
              ]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('auth.goBack')}
                hitSlop={12}
                onPress={() => {
                  void (async () => {
                    await endRecoverySession();
                    router.replace('/reset-password');
                  })();
                }}
                style={{ width: 24 * scale, height: 24 * scale, alignItems: 'center', justifyContent: 'center' }}>
                <Image
                  source={require('@/assets/images/reset-password/back.png')}
                  contentFit="contain"
                  accessible={false}
                  style={{ width: 20 * scale, height: 20 * scale }}
                />
              </Pressable>
              <Image
                source={require('@/assets/images/reset-password/logo.png')}
                contentFit="contain"
                accessibilityLabel="FindThatFit"
                style={{ width: 31 * scale, height: 20 * scale }}
              />
            </View>

            <Text style={[styles.title, { marginTop: 75 * scale, fontSize: 30 * scale, lineHeight: 36 * scale }]}>
              {t('auth.newPasswordTitle')}
            </Text>
            <Text style={[styles.subtitle, { marginTop: 10 * scale, paddingHorizontal: 31 * scale, fontSize: 13 * scale, lineHeight: 18 * scale }]}>
              {t('auth.newPasswordBody')}
            </Text>

            <View style={{ marginTop: 26 * scale, alignItems: 'center', gap: 12 * scale }}>
              <SecretField
                scale={scale}
                value={password}
                placeholder={t('auth.newPassword')}
                hidden={hidden}
                onToggle={() => setHidden((value) => !value)}
                onChangeText={setPassword}
              />
              <SecretField
                scale={scale}
                value={confirm}
                placeholder={t('auth.confirmPassword')}
                hidden={confirmHidden}
                onToggle={() => setConfirmHidden((value) => !value)}
                onChangeText={setConfirm}
              />
            </View>

            {password.length > 0 ? (
              <View style={{ marginTop: 16 * scale, paddingHorizontal: 31 * scale, gap: 6 * scale }}>
                <Rule met={rules.length} failed={submitted && !rules.length} label={t('auth.ruleLength')} scale={scale} />
                <Rule met={rules.number} failed={submitted && !rules.number} label={t('auth.ruleNumber')} scale={scale} />
                <Rule met={rules.upper} failed={submitted && !rules.upper} label={t('auth.ruleUpper')} scale={scale} />
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: saving }}
              onPress={() => {
                void save();
              }}
              style={({ pressed }) => [
                styles.primary,
                {
                  marginTop: 25 * scale,
                  width: 341 * scale,
                  height: 51 * scale,
                  borderRadius: 10 * scale,
                },
                pressed && !saving && styles.pressed,
              ]}>
              <Text style={[styles.primaryLabel, { fontSize: 16 * scale }]}>
                {updated ? t('auth.passwordUpdated') : saving ? t('auth.saving') : t('auth.updatePassword')}
              </Text>
            </Pressable>

            {error ? (
              <Text style={[styles.errorText, { marginTop: 10 * scale, fontSize: 12 * scale, lineHeight: 16 * scale }]}>
                {error}
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function SecretField({
  scale,
  value,
  placeholder,
  hidden,
  onToggle,
  onChangeText,
}: {
  scale: number;
  value: string;
  placeholder: string;
  hidden: boolean;
  onToggle: () => void;
  onChangeText: (value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <View
      style={[
        styles.field,
        {
          width: 341 * scale,
          height: 51 * scale,
          borderRadius: 14 * scale,
          paddingHorizontal: 16 * scale,
          gap: 10 * scale,
        },
      ]}>
      <Image
        source={require('@/assets/images/login/lock.png')}
        contentFit="contain"
        accessible={false}
        style={{ width: 20 * scale, height: 20 * scale }}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textSubtle}
        secureTextEntry={hidden}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        textContentType="newPassword"
        accessibilityLabel={placeholder}
        underlineColorAndroid="transparent"
        style={[styles.input, centeredInput, { fontSize: 15 * scale }]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={hidden ? t('common.showPassword') : t('common.hidePassword')}
        hitSlop={10}
        onPress={onToggle}>
        <Image
          source={hidden ? require('@/assets/images/login/eye-off.png') : require('@/assets/images/login/eye.png')}
          contentFit="contain"
          accessible={false}
          style={{ width: 22 * scale, height: 22 * scale }}
        />
      </Pressable>
    </View>
  );
}

function Rule({ met, failed, label, scale }: { met: boolean; failed?: boolean; label: string; scale: number }) {
  const color = met ? palette.text : failed ? ERROR : INACTIVE;
  const size = 15 * scale;
  return (
    <View style={[styles.rule, Platform.OS === 'android' ? { alignSelf: 'stretch' } : null, { height: 21 * scale, gap: 10 * scale }]}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.5 * scale,
          borderColor: met ? SUCCESS : failed ? ERROR : RULE_RING,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {met ? (
          <View
            style={{
              width: 6 * scale,
              height: 3 * scale,
              borderLeftWidth: 1.5 * scale,
              borderBottomWidth: 1.5 * scale,
              borderColor: SUCCESS,
              transform: [{ rotate: '-45deg' }, { translateY: -1 * scale }],
            }}
          />
        ) : null}
      </View>
      <Text
        numberOfLines={Platform.OS === 'android' ? 1 : undefined}
        style={{
          flexShrink: Platform.OS === 'android' ? 0 : undefined,
          fontFamily: sf.regular,
          fontSize: 13 * scale,
          lineHeight: 18 * scale,
          color,
          fontWeight: '400',
          ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
        }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
    letterSpacing: -0.4,
  },
  subtitle: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: INPUT_STROKE,
  },
  input: {
    flex: 1,
    fontFamily: sf.regular,
    color: palette.text,
    fontWeight: '400',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as unknown as undefined } : null),
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  primary: {
    alignSelf: 'center',
    backgroundColor: palette.logo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  errorText: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: ERROR,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
});
