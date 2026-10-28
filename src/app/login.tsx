import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { centeredInput } from '@/lib/input-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { restoreFreeLibrary } from '@/lib/collections';
import { resetHistoryItems } from '@/lib/history-items';
import { clearNotices, restoreNotices } from '@/lib/inbox';
import { settleAccount } from '@/lib/intro';
import { enterMainApp } from '@/lib/navigation';
import { signInWithEmail } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase';

const TOGGLE_BG = '#DFDFDF';
const INPUT_STROKE = '#EBEBEB';
const ERROR = '#D4585E';

export default function LoginScreen() {
  const { t } = useTranslation();
  const { height, insets, scale, frameWidth } = usePhoneFrame();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordHidden, setPasswordHidden] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordValid = password.length >= 8 && /\d/.test(password) && /[A-Z]/.test(password);
  const emailError = submitted ? (!email.trim() ? t('auth.enterEmail') : !emailValid ? t('auth.validEmail') : '') : '';
  const passwordError = submitted
    ? !password
      ? t('auth.enterPassword')
      : !passwordValid
        ? t('auth.incorrectPassword')
        : ''
    : '';

  const submitLogin = async () => {
    setSubmitted(true);
    setAuthError('');
    if (!emailValid || !passwordValid || submitting) return;
    if (!isSupabaseConfigured()) {
      settleAccount();
      restoreFreeLibrary();
      resetHistoryItems();
      restoreNotices();
      enterMainApp();
      return;
    }
    setSubmitting(true);
    const result = await signInWithEmail(email, password);
    setSubmitting(false);
    if (!result.ok) {
      setAuthError(result.code === 'invalid' ? t('auth.incorrectPassword') : t('auth.couldNotContinue'));
      return;
    }
    settleAccount();
    clearNotices();
    enterMainApp();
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
                onPress={() => router.back()}
                style={{ width: 24 * scale, height: 24 * scale, alignItems: 'center', justifyContent: 'center' }}>
                <Image
                  source={require('@/assets/images/login/back.png')}
                  contentFit="contain"
                  accessible={false}
                  style={{ width: 20 * scale, height: 20 * scale }}
                />
              </Pressable>
              <Image
                source={require('@/assets/images/login/logo.png')}
                contentFit="contain"
                accessibilityLabel="FindThatFit"
                style={{ width: 31 * scale, height: 20 * scale }}
              />
            </View>

            <Text
              style={[
                styles.title,
                {
                  marginTop: 75 * scale,
                  fontSize: 30 * scale,
                  lineHeight: 36 * scale,
                },
              ]}>
              {t('auth.welcomeBack')}
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  marginTop: 10 * scale,
                  fontSize: 13 * scale,
                  lineHeight: 18 * scale,
                },
              ]}>
              {t('auth.loginBody')}
            </Text>

            <View
              style={[
                styles.toggle,
                {
                  marginTop: 26 * scale,
                  width: 322 * scale,
                  height: 51 * scale,
                  borderRadius: 26 * scale,
                },
              ]}>
              <View
                pointerEvents="none"
                style={[
                  styles.activePill,
                  {
                    right: 4 * scale,
                    width: 164 * scale,
                    height: 43 * scale,
                    borderRadius: 22 * scale,
                  },
                ]}
              />
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: false }}
                onPress={() => router.push('/create-account')}
                style={[styles.toggleSide, { flex: 1, paddingLeft: 33 * scale, alignItems: 'flex-start' }]}>
                <Text style={[styles.toggleLabel, { fontSize: 16 * scale }]}>{t('auth.createAccount')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: true }}
                style={[styles.toggleSide, { width: 172 * scale }]}>
                <Text style={[styles.toggleLabel, { fontSize: 16 * scale }]}>{t('auth.logIn')}</Text>
              </Pressable>
            </View>

            <View style={{ marginTop: 38 * scale, gap: 12 * scale, alignItems: 'center' }}>
              <Field
                scale={scale}
                icon={require('@/assets/images/login/mail.png')}
                placeholder={t('auth.email')}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="off"
                keyboardType="email-address"
                textContentType="none"
                importantForAutofill="no"
                preventAutofill
                error={emailError}
              />
              <Field
                scale={scale}
                icon={require('@/assets/images/login/lock.png')}
                placeholder={t('auth.yourPassword')}
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
                autoComplete="off"
                secureTextEntry={passwordHidden}
                textContentType="none"
                importantForAutofill="no"
                preventAutofill
                error={passwordError}
                trailing={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={passwordHidden ? t('common.showPassword') : t('common.hidePassword')}
                    hitSlop={10}
                    onPress={() => setPasswordHidden((hidden) => !hidden)}>
                    <Image
                      source={
                        passwordHidden
                          ? require('@/assets/images/login/eye-off.png')
                          : require('@/assets/images/login/eye.png')
                      }
                      contentFit="contain"
                      accessible={false}
                      style={{ width: 22 * scale, height: 22 * scale }}
                    />
                  </Pressable>
                }
              />
            </View>

            <View style={{ width: 341 * scale, alignSelf: 'center', alignItems: 'flex-end' }}>
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push('/reset-password')}
                style={{ marginTop: 14 * scale }}>
                <Text style={[styles.forgot, { fontSize: 13 * scale, lineHeight: 18 * scale }]}>
                  {t('auth.forgot')}
                </Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: submitting }}
              onPress={() => {
                void submitLogin();
              }}
              style={({ pressed }) => [
                styles.primary,
                {
                  marginTop: 22 * scale,
                  width: 341 * scale,
                  height: 51 * scale,
                  borderRadius: 10 * scale,
                },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.primaryLabel, { fontSize: 16 * scale }]}>{t('auth.login')}</Text>
            </Pressable>

            {authError ? (
              <Text
                style={[
                  styles.errorText,
                  { width: 341 * scale, alignSelf: 'center', marginTop: 10 * scale, fontSize: 12 * scale, lineHeight: 16 * scale },
                ]}>
                {authError}
              </Text>
            ) : null}

            <View style={[styles.divider, { marginTop: 34 * scale, width: 341 * scale, gap: 12 * scale }]}>
              <View style={styles.dividerLine} />
              <Text style={[styles.dividerLabel, { fontSize: 13 * scale }]}>{t('common.or')}</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={{ marginTop: 20 * scale, gap: 12 * scale, alignItems: 'center' }}>
              <SocialButton
                scale={scale}
                label={t('auth.continueGoogle')}
                icon={require('@/assets/images/login/google.png')}
                iconWidth={22}
                iconHeight={22}
              />
              <SocialButton
                scale={scale}
                label={t('auth.continueApple')}
                icon={require('@/assets/images/login/apple.png')}
                iconWidth={20}
                iconHeight={22}
              />
            </View>

            <View style={[styles.footer, { marginTop: 28 * scale, gap: 4 * scale }]}>
              <Text style={[styles.footerText, { fontSize: 15 * scale, lineHeight: 20 * scale }]}>
                {t('auth.newHere')}
              </Text>
              <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.push('/create-account')}>
                <Text style={[styles.footerLink, { fontSize: 15 * scale, lineHeight: 20 * scale }]}>{t('auth.create')}</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field({
  scale,
  icon,
  placeholder,
  value,
  onChangeText,
  trailing,
  secureTextEntry,
  autoCapitalize,
  autoComplete,
  keyboardType,
  textContentType,
  importantForAutofill,
  preventAutofill,
  error,
}: {
  scale: number;
  icon: number;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  trailing?: ReactNode;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'words' | 'sentences' | 'characters';
  autoComplete?: 'email' | 'current-password' | 'off';
  keyboardType?: 'default' | 'email-address';
  textContentType?: 'emailAddress' | 'password' | 'none';
  importantForAutofill?: 'no';
  preventAutofill?: boolean;
  error?: string;
}) {
  const fieldRef = useRef<View>(null);
  const focused = useRef(false);

  useEffect(() => {
    if (!preventAutofill || Platform.OS !== 'web') return;
    const root = fieldRef.current as unknown as HTMLElement | null;
    const clearFilledValue = () => {
      if (focused.current) return;
      const input = root?.querySelector('input');
      if (input?.value) input.value = '';
    };
    clearFilledValue();
    const interval = setInterval(clearFilledValue, 200);
    const stop = setTimeout(() => clearInterval(interval), 2000);
    return () => {
      clearInterval(interval);
      clearTimeout(stop);
    };
  }, [preventAutofill]);

  return (
    <View ref={fieldRef} style={{ width: 341 * scale }}>
      <View
        style={[
          styles.field,
          {
            height: 51 * scale,
            borderRadius: 14 * scale,
            paddingHorizontal: 16 * scale,
            gap: 10 * scale,
          },
          error ? { borderColor: ERROR } : null,
        ]}>
        <Image source={icon} contentFit="contain" accessible={false} style={{ width: 20 * scale, height: 20 * scale }} />
        <TextInput
          value={value}
          onFocus={() => {
            focused.current = true;
          }}
          onChangeText={(text) => {
            if (preventAutofill && !focused.current) return;
            onChangeText(text);
          }}
          placeholder={placeholder}
          placeholderTextColor={palette.textSubtle}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          keyboardType={keyboardType}
          textContentType={textContentType}
          importantForAutofill={importantForAutofill}
          accessibilityLabel={placeholder}
          underlineColorAndroid="transparent"
          style={[styles.input, centeredInput, { fontSize: 15 * scale }]}
        />
        {trailing}
      </View>
      {error ? (
        <Text style={[styles.errorText, { marginTop: 6 * scale, fontSize: 12 * scale, lineHeight: 16 * scale }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function SocialButton({
  scale,
  label,
  icon,
  iconWidth,
  iconHeight,
}: {
  scale: number;
  label: string;
  icon: number;
  iconWidth: number;
  iconHeight: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {}}
      style={({ pressed }) => [
        styles.social,
        {
          width: 341 * scale,
          height: 51 * scale,
          borderRadius: 14 * scale,
          gap: 10 * scale,
        },
        pressed && styles.pressed,
      ]}>
      <Image
        source={icon}
        contentFit="contain"
        accessible={false}
        style={{ width: iconWidth * scale, height: iconHeight * scale }}
      />
      <Text style={[styles.socialLabel, { fontSize: 16 * scale }]}>{label}</Text>
    </Pressable>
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
  toggle: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOGGLE_BG,
  },
  activePill: {
    position: 'absolute',
    backgroundColor: palette.white,
    ...Platform.select({
      web: { boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.08)' },
      default: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
        elevation: 1,
      },
    }),
  },
  toggleSide: {
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleLabel: {
    fontFamily: sf.medium,
    color: palette.textMuted,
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
    color: palette.textSubtle,
    fontWeight: '400',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as unknown as undefined } : null),
  },
  forgot: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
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
  divider: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E4E4E4',
  },
  dividerLabel: {
    fontFamily: sf.regular,
    color: '#A0A0A0',
    fontWeight: '400',
  },
  social: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.textSubtle,
  },
  socialLabel: {
    fontFamily: sf.medium,
    color: palette.text,
    fontWeight: '400',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontFamily: sf.regular,
    color: '#8A8A8A',
    fontWeight: '400',
  },
  footerLink: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  errorText: {
    fontFamily: sf.regular,
    color: ERROR,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
});
