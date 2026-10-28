import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { sendPasswordReset, verifyPasswordCode } from '@/lib/auth';
import { centeredInput } from '@/lib/input-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { isSupabaseConfigured } from '@/lib/supabase';

const INPUT_STROKE = '#EBEBEB';
const ERROR = '#D4585E';

export default function ResetCodeScreen() {
  const { t } = useTranslation();
  const { height, insets, scale, frameWidth } = usePhoneFrame();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = typeof params.email === 'string' ? params.email : '';

  useEffect(() => {
    if (!email) router.replace('/reset-password');
  }, [email]);

  const [code, setCode] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState('');

  const codeValid = /^\d{6,10}$/.test(code.trim());
  const codeError = error || (submitted && !codeValid ? t('auth.enterCode') : '');

  const verify = async () => {
    setSubmitted(true);
    setError('');
    setResent(false);
    if (!codeValid || verifying) return;
    if (!isSupabaseConfigured()) {
      router.push({ pathname: '/reset-new-password', params: { email } });
      return;
    }
    setVerifying(true);
    const result = await verifyPasswordCode(email, code);
    setVerifying(false);
    if (!result.ok) {
      setError(result.code === 'invalid' ? t('auth.codeInvalid') : t('auth.couldNotContinue'));
      return;
    }
    router.push({ pathname: '/reset-new-password', params: { email } });
  };

  const resend = async () => {
    if (resending || !email) return;
    setError('');
    setResending(true);
    if (isSupabaseConfigured()) {
      const result = await sendPasswordReset(email);
      setResending(false);
      if (!result.ok) {
        setError(t('auth.couldNotContinue'));
        return;
      }
    } else {
      setResending(false);
    }
    setResent(true);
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
              {t('auth.codeTitle')}
            </Text>
            <Text style={[styles.subtitle, { marginTop: 10 * scale, paddingHorizontal: 31 * scale, fontSize: 13 * scale, lineHeight: 18 * scale }]}>
              {t('auth.codeBody', { email })}
            </Text>

            <View style={{ marginTop: 26 * scale, alignItems: 'center' }}>
              <View style={{ width: 341 * scale }}>
                <View
                  style={[
                    styles.field,
                    {
                      height: 51 * scale,
                      borderRadius: 14 * scale,
                      paddingHorizontal: 16 * scale,
                    },
                    codeError ? { borderColor: ERROR } : null,
                  ]}>
                  <TextInput
                    value={code}
                    onChangeText={(value) => {
                      setCode(value.replace(/\D/g, '').slice(0, 8));
                      setError('');
                      setResent(false);
                    }}
                    placeholder={t('auth.enterCode')}
                    placeholderTextColor={palette.textSubtle}
                    keyboardType="number-pad"
                    autoComplete="one-time-code"
                    textContentType="oneTimeCode"
                    maxLength={10}
                    accessibilityLabel={t('auth.enterCode')}
                    underlineColorAndroid="transparent"
                    style={[styles.input, centeredInput, styles.codeInput, { fontSize: 18 * scale, letterSpacing: 4 * scale }]}
                  />
                </View>
                {codeError ? (
                  <Text style={[styles.errorText, { marginTop: 6 * scale, fontSize: 12 * scale, lineHeight: 16 * scale }]}>
                    {codeError}
                  </Text>
                ) : null}
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: verifying }}
              onPress={() => {
                void verify();
              }}
              style={({ pressed }) => [
                styles.primary,
                {
                  marginTop: 25 * scale,
                  width: 341 * scale,
                  height: 51 * scale,
                  borderRadius: 10 * scale,
                },
                pressed && !verifying && styles.pressed,
              ]}>
              <Text style={[styles.primaryLabel, { fontSize: 16 * scale }]}>
                {verifying ? t('auth.verifying') : t('auth.verifyCode')}
              </Text>
            </Pressable>

            <View style={[styles.sentRow, { marginTop: 14 * scale }]}>
              <Text style={[styles.sentHint, { fontSize: 13 * scale, lineHeight: 18 * scale }]}>
                {resent ? `${t('auth.resetSent')}. ` : `${t('auth.resetExpires')} `}
              </Text>
              <Pressable accessibilityRole="link" hitSlop={8} onPress={() => void resend()}>
                <Text style={[styles.requestLink, { fontSize: 13 * scale, lineHeight: 18 * scale }]}>
                  {resending ? t('auth.sending') : t('auth.requestNew')}
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  codeInput: {
    textAlign: 'center',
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
  sentRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    paddingHorizontal: 31,
  },
  sentHint: {
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  requestLink: {
    fontFamily: sf.medium,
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
