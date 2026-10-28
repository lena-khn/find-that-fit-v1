import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { centeredInput } from '@/lib/input-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { sendPasswordReset } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase';

const INPUT_STROKE = '#EBEBEB';
const ERROR = '#D4585E';

export default function ResetPasswordScreen() {
  const { t } = useTranslation();
  const { height, insets, scale, frameWidth } = usePhoneFrame();

  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const emailError = submitted
    ? !email.trim()
      ? t('auth.enterEmail')
      : !emailValid
        ? t('auth.validEmail')
        : ''
    : '';

  const sendReset = async () => {
    setSubmitted(true);
    setSendError('');
    if (!emailValid || sending) return;
    setSending(true);
    if (isSupabaseConfigured()) {
      const result = await sendPasswordReset(email);
      if (!result.ok) {
        setSending(false);
        setSendError(t('auth.couldNotContinue'));
        return;
      }
    }
    setSending(false);
    router.push({ pathname: '/reset-code', params: { email: email.trim() } });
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

            <Text
              style={[
                styles.title,
                {
                  marginTop: 75 * scale,
                  fontSize: 30 * scale,
                  lineHeight: 36 * scale,
                },
              ]}>
              {t('auth.resetTitle')}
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
              {t('auth.resetBody')}
            </Text>

            <View style={{ marginTop: 26 * scale, alignItems: 'center' }}>
              <Field
                scale={scale}
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  setSendError('');
                }}
                error={emailError}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={sending ? t('auth.sending') : t('auth.sendReset')}
              onPress={() => {
                void sendReset();
              }}
              style={({ pressed }) => [
                styles.primary,
                {
                  marginTop: 25 * scale,
                  width: 341 * scale,
                  height: 51 * scale,
                  borderRadius: 10 * scale,
                  flexDirection: 'row',
                  gap: 8 * scale,
                },
                pressed && !sending && styles.pressed,
              ]}>
              <Text style={[styles.primaryLabel, { fontSize: 16 * scale }]}>
                {sending ? t('auth.sending') : t('auth.sendReset')}
              </Text>
            </Pressable>

            {sendError ? (
              <Text style={[styles.errorText, { marginTop: 10 * scale, fontSize: 12 * scale, lineHeight: 16 * scale }]}>
                {sendError}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="link"
              onPress={() => router.push('/login')}
              style={{ marginTop: 25 * scale, alignSelf: 'center' }}>
              <Text style={[styles.backLink, { fontSize: 16 * scale, lineHeight: 22 * scale }]}>{t('auth.backToLogin')}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field({
  scale,
  value,
  onChangeText,
  error,
}: {
  scale: number;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
}) {
  const { t } = useTranslation();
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
          source={require('@/assets/images/reset-password/mail.png')}
          contentFit="contain"
          accessible={false}
          style={{ width: 20 * scale, height: 20 * scale }}
        />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={t('auth.email')}
          placeholderTextColor={palette.textSubtle}
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          accessibilityLabel={t('auth.email')}
          underlineColorAndroid="transparent"
          style={[styles.input, centeredInput, { fontSize: 15 * scale }]}
        />
      </View>
      {error ? (
        <Text style={[styles.errorText, { marginTop: 6 * scale, fontSize: 12 * scale, lineHeight: 16 * scale }]}>
          {error}
        </Text>
      ) : null}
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
    color: palette.textSubtle,
    fontWeight: '400',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as unknown as undefined } : null),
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
  backLink: {
    textAlign: 'center',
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
