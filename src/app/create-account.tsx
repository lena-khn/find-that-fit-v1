import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { centeredInput } from '@/lib/input-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { saveAccountName } from '@/lib/account';
import { pullAccount, pushProfile } from '@/lib/account-data';
import { signUpWithEmail } from '@/lib/auth';
import { clearLibrary } from '@/lib/collections';
import { clearHistoryItems } from '@/lib/history-items';
import { clearNotices } from '@/lib/inbox';
import { settleAccount, startNewAccount } from '@/lib/intro';
import { enterMainApp } from '@/lib/navigation';
import { getProfile, saveProfile } from '@/lib/profile';
import { clearRecentSearches } from '@/lib/recent-searches';
import { resetFreeQuota } from '@/lib/search-quota';
import { isSupabaseConfigured } from '@/lib/supabase';

const TOGGLE_BG = '#DFDFDF';
const INPUT_STROKE = '#EBEBEB';
const INACTIVE = '#B5B5B5';
const RULE_RING = '#D0D0D0';
const SUCCESS = '#60BA6A';
const ERROR = '#D4585E';

export default function CreateAccountScreen() {
  const { t } = useTranslation();
  const { height, insets, scale, frameWidth } = usePhoneFrame();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordHidden, setPasswordHidden] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const showRules = password.length > 0;
  const rules = {
    length: password.length >= 8,
    number: /\d/.test(password),
    upper: /[A-Z]/.test(password),
  };
  const passwordValid = rules.length && rules.number && rules.upper;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const nameError = submitted && !name.trim() ? t('auth.enterName') : '';
  const emailError = submitted
    ? !email.trim()
      ? t('auth.enterEmail')
      : !emailValid
        ? t('auth.validEmail')
        : ''
    : '';
  const passwordError = submitted
    ? !password
      ? t('auth.createPasswordError')
      : !passwordValid
        ? t('auth.passwordRules')
        : ''
    : '';
  const agreementError = submitted && !agreed ? t('auth.agree') : '';

  const submitAccount = async () => {
    setSubmitted(true);
    setAuthError('');
    if (!name.trim() || !emailValid || !passwordValid || !agreed || submitting) return;
    const accountName = name.trim();
    if (!isSupabaseConfigured()) {
      void saveAccountName(accountName);
      saveProfile({ ...getProfile(), name: accountName, email: email.trim(), plan: 'Free' });
      clearRecentSearches();
      clearLibrary();
      clearHistoryItems();
      clearNotices();
      resetFreeQuota();
      startNewAccount();
      router.push({ pathname: '/first-time-offer', params: { name: accountName } });
      return;
    }
    setSubmitting(true);
    try {
      const result = await signUpWithEmail({ name: accountName, email, password });
      if (!result.ok) {
        setAuthError(
          result.code === 'email-taken'
            ? t('auth.emailTaken')
            : result.code === 'confirm'
              ? t('auth.confirmEmail')
              : t('auth.couldNotContinue'),
        );
        return;
      }
      if (result.existing) {
        settleAccount();
        enterMainApp();
        return;
      }
      void saveAccountName(accountName);
      clearRecentSearches();
      clearLibrary();
      clearHistoryItems();
      clearNotices();
      resetFreeQuota();
      saveProfile({
        ...getProfile(),
        name: accountName,
        username: result.username,
        email: email.trim(),
        plan: 'Free',
        photoUri: null,
      });
      await pushProfile(getProfile());
      await pullAccount();
      startNewAccount();
      router.push({ pathname: '/first-time-offer', params: { name: accountName } });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
                  source={require('@/assets/images/create-account/back.png')}
                  contentFit="contain"
                  accessible={false}
                  style={{ width: 20 * scale, height: 20 * scale }}
                />
              </Pressable>
              <Image
                source={require('@/assets/images/create-account/logo.png')}
                contentFit="contain"
                accessibilityLabel="FindThatFit"
                style={{ width: 31 * scale, height: 20 * scale }}
              />
            </View>

            <Text
              style={[
                styles.title,
                {
                  marginTop: 71 * scale,
                  fontSize: 30 * scale,
                  lineHeight: 36 * scale,
                },
              ]}>
              {t('auth.createTitle')}
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  marginTop: 12 * scale,
                  fontSize: 13 * scale,
                  lineHeight: 18 * scale,
                },
              ]}>
              {t('auth.createBody')}
            </Text>

            <View
              style={[
                styles.toggle,
                {
                  marginTop: 43 * scale,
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
                    left: 4 * scale,
                    width: 164 * scale,
                    height: 43 * scale,
                    borderRadius: 22 * scale,
                  },
                ]}
              />
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: true }}
                style={[styles.toggleSide, { width: 172 * scale }]}>
                <Text style={[styles.toggleLabel, { fontSize: 16 * scale }]}>{t('auth.createAccount')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: false }}
                onPress={() => router.push('/login')}
                style={[styles.toggleSide, { flex: 1 }]}>
                <Text style={[styles.toggleLabel, { fontSize: 16 * scale }]}>{t('auth.logIn')}</Text>
              </Pressable>
            </View>

            <View style={{ marginTop: 38 * scale, gap: 12 * scale, alignItems: 'center' }}>
              <Field
                scale={scale}
                icon={require('@/assets/images/create-account/person.png')}
                placeholder={t('auth.yourName')}
                value={name}
                onChangeText={(value) => setName(value ? value.charAt(0).toUpperCase() + value.slice(1) : value)}
                autoCapitalize="sentences"
                autoComplete="name"
                textContentType="name"
                error={nameError}
              />
              <Field
                scale={scale}
                icon={require('@/assets/images/create-account/mail.png')}
                placeholder={t('auth.email')}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                error={emailError}
              />
              <Field
                scale={scale}
                icon={require('@/assets/images/create-account/lock.png')}
                placeholder={t('auth.createPassword')}
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
                autoComplete="new-password"
                secureTextEntry={passwordHidden}
                textContentType="newPassword"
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
                          ? require('@/assets/images/create-account/eye-off.png')
                          : require('@/assets/images/create-account/eye.png')
                      }
                      contentFit="contain"
                      accessible={false}
                      style={{ width: 22 * scale, height: 22 * scale }}
                    />
                  </Pressable>
                }
              />
            </View>

            {showRules ? (
              <View style={{ marginTop: 12 * scale, paddingLeft: 31 * scale }}>
                <Rule met={rules.length} failed={submitted && !rules.length} label={t('auth.ruleLength')} scale={scale} />
                <Rule met={rules.number} failed={submitted && !rules.number} label={t('auth.ruleNumber')} scale={scale} />
                <Rule met={rules.upper} failed={submitted && !rules.upper} label={t('auth.ruleUpper')} scale={scale} />
              </View>
            ) : null}

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agreed }}
              onPress={() => setAgreed((value) => !value)}
              style={[
                styles.agreement,
                {
                  marginTop: (showRules ? 18 : 20) * scale,
                  paddingHorizontal: 31 * scale,
                  gap: 14 * scale,
                },
              ]}>
              <CheckBox checked={agreed} invalid={Boolean(agreementError)} scale={scale} />
              <View style={{ flex: 1, maxWidth: 250 * scale }}>
                <Text style={[styles.agreementText, { fontSize: 14 * scale, lineHeight: 18 * scale }]}>
                  {t('auth.agreeLabel')}
                </Text>
                {agreementError ? (
                  <Text style={[styles.errorText, { marginTop: 4 * scale, fontSize: 12 * scale, lineHeight: 16 * scale }]}>
                    {agreementError}
                  </Text>
                ) : null}
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: submitting }}
              onPress={() => {
                void submitAccount();
              }}
              style={({ pressed }) => [
                styles.primary,
                {
                  marginTop: (showRules ? 27 : 22) * scale,
                  width: 341 * scale,
                  height: 51 * scale,
                  borderRadius: 10 * scale,
                },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.primaryLabel, { fontSize: 16 * scale }]}>{t('auth.create')}</Text>
            </Pressable>

            {authError ? (
              <Text
                style={[
                  styles.errorText,
                  { marginTop: 10 * scale, paddingHorizontal: 31 * scale, fontSize: 12 * scale, lineHeight: 16 * scale },
                ]}>
                {authError}
              </Text>
            ) : null}

            <View style={[styles.footer, { marginTop: 28 * scale, gap: 4 * scale }]}>
              <Text style={[styles.footerText, { fontSize: 16 * scale, lineHeight: 22 * scale }]}>
                {t('auth.haveAccount')}
              </Text>
              <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.push('/login')}>
                <Text style={[styles.footerLink, { fontSize: 16 * scale, lineHeight: 22 * scale }]}>{t('auth.login')}</Text>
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
  autoComplete?: 'name' | 'email' | 'new-password';
  keyboardType?: 'default' | 'email-address';
  textContentType?: 'name' | 'emailAddress' | 'newPassword';
  error?: string;
}) {
  return (
    <View style={{ width: 341 * scale }}>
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
        <Image
          source={icon}
          contentFit="contain"
          accessible={false}
          style={{ width: 20 * scale, height: 20 * scale }}
        />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={palette.textSubtle}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          keyboardType={keyboardType}
          textContentType={textContentType}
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

function Rule({
  met,
  failed,
  label,
  scale,
}: {
  met: boolean;
  failed?: boolean;
  label: string;
  scale: number;
}) {
  const color = met ? palette.text : failed ? ERROR : INACTIVE;
  return (
    <View style={[styles.rule, { height: 21 * scale, gap: 10 * scale }]}>
      <Mark met={met} failed={failed} scale={scale} />
      <Text
        style={{
          fontFamily: sf.regular,
          fontSize: 13 * scale,
          lineHeight: 18 * scale,
          color,
          fontWeight: '400',
        }}>
        {label}
      </Text>
    </View>
  );
}

function Mark({ met, failed, scale }: { met: boolean; failed?: boolean; scale: number }) {
  const size = 15 * scale;
  const color = met ? SUCCESS : failed ? ERROR : RULE_RING;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderColor: color,
        backgroundColor: met ? SUCCESS : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {met ? <CheckGlyph size={size} /> : null}
    </View>
  );
}

function CheckBox({ checked, invalid, scale }: { checked: boolean; invalid?: boolean; scale: number }) {
  const size = 18 * scale;
  const color = checked ? SUCCESS : invalid ? ERROR : RULE_RING;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 5 * scale,
        borderWidth: 1.5,
        borderColor: color,
        backgroundColor: checked ? SUCCESS : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 1 * scale,
      }}>
      {checked ? <CheckGlyph size={size} /> : null}
    </View>
  );
}

function CheckGlyph({ size }: { size: number }) {
  return (
    <View
      style={{
        width: size * 0.42,
        height: size * 0.22,
        borderLeftWidth: Math.max(1.5, size * 0.1),
        borderBottomWidth: Math.max(1.5, size * 0.1),
        borderColor: palette.white,
        transform: [{ rotate: '-45deg' }, { translateY: -size * 0.06 }],
      }}
    />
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
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  agreement: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  agreementText: {
    flex: 1,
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
    color: '#000000',
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
  errorText: {
    fontFamily: sf.regular,
    color: ERROR,
    fontWeight: '400',
  },
});
