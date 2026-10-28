import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from '@/components/sharp-image';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { FieldLabel, HAIRLINE, PLACEHOLDER, SettingsHeader, webInput } from '@/components/settings/ui';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { centeredInput, topInput } from '@/lib/input-text';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { pickProfilePhoto } from '@/lib/photos';

const MAIL = require('@/assets/images/login/mail.png');
const ATTACH = require('@/assets/images/support/attach.png');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CHIP = '#2A2A2A';
const OUTLINE = '#999999';
const OPTIONAL = '#A0A0A0';

const TOPICS = [
  { id: 'match', label: 'support.match' },
  { id: 'billing', label: 'support.billing' },
  { id: 'account', label: 'support.account' },
  { id: 'bug', label: 'support.bug' },
  { id: 'other', label: 'support.other' },
] as const;

type TopicId = (typeof TOPICS)[number]['id'];

export default function SupportScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [topic, setTopic] = useState<TopicId>('match');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [attachment, setAttachment] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [picking, setPicking] = useState(false);

  const trimmedEmail = email.trim();
  const emailError = !attempted
    ? ''
    : !trimmedEmail
      ? t('support.needEmail')
      : !EMAIL.test(trimmedEmail)
        ? t('support.invalidEmail')
        : '';
  const messageError = attempted && !message.trim() ? t('support.needMessage') : '';

  const attach = async () => {
    if (picking) return;
    setPicking(true);
    try {
      const uri = await pickProfilePhoto();
      if (uri) setAttachment(uri);
    } finally {
      setPicking(false);
    }
  };

  const send = () => {
    const nextEmail = email.trim();
    const invalid = !nextEmail || !EMAIL.test(nextEmail) || !message.trim();
    setAttempted(true);
    if (invalid) return;
    router.push({ pathname: '/support-sent', params: { email: nextEmail } });
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <SettingsHeader title={t('support.title')} scale={scale} top={Math.max(insets.top + s(8), s(36))} fallback="/help" below={s(CONTENT_GAP)} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: s(24) }}>
          <View style={{ marginTop: s(12), marginHorizontal: s(26) }}>
            <FieldLabel scale={scale}>{t('support.about')}</FieldLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s(12), marginTop: s(4) }}>
              {TOPICS.map((item) => {
                const selected = topic === item.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={t(item.label)}
                    onPress={() => setTopic(item.id)}
                    style={{
                      height: s(29),
                      paddingHorizontal: s(22),
                      borderRadius: s(15),
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: selected ? CHIP : 'transparent',
                      borderWidth: 1,
                      borderColor: selected ? CHIP : OUTLINE,
                    }}>
                    <Text
                      style={{
                        fontFamily: selected ? sf.semibold : sf.medium,
                        fontWeight: '400',
                        fontSize: s(14),
                        lineHeight: s(16),
                        color: selected ? palette.white : palette.text,
                      }}>
                      {t(item.label)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ marginTop: s(24), marginHorizontal: s(26) }}>
            <FieldLabel scale={scale}>{t('support.email')}</FieldLabel>
            <View
              style={{
                height: s(51),
                borderRadius: s(16),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: HAIRLINE,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: s(14),
              }}>
              <Image source={MAIL} contentFit="contain" style={{ width: s(18), height: s(18), marginRight: s(10) }} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder={t('support.emailPlaceholder')}
                placeholderTextColor={PLACEHOLDER}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="off"
                underlineColorAndroid="transparent"
                style={[styles.input, centeredInput, { flex: 1, fontSize: s(15) }, webInput]}
              />
            </View>
            {emailError ? (
              <Text style={[styles.error, { fontSize: s(12), lineHeight: s(16), marginTop: s(8) }]}>{emailError}</Text>
            ) : null}
          </View>

          <View style={{ marginTop: s(24), marginHorizontal: s(26) }}>
            <FieldLabel scale={scale}>{t('support.message')}</FieldLabel>
            <View
              style={{
                height: s(164),
                borderRadius: s(16),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: HAIRLINE,
                paddingHorizontal: s(16),
                paddingTop: s(14),
              }}>
              <TextInput
                value={message}
                onChangeText={setMessage}
                placeholder={t('support.messagePlaceholder')}
                placeholderTextColor={PLACEHOLDER}
                multiline
                underlineColorAndroid="transparent"
                style={[styles.input, styles.message, topInput, { fontSize: s(15), lineHeight: s(20) }, webInput]}
              />
            </View>
            {messageError ? (
              <Text style={[styles.error, { fontSize: s(12), lineHeight: s(16), marginTop: s(8) }]}>{messageError}</Text>
            ) : null}
          </View>

          <View style={{ marginTop: s(24), marginHorizontal: s(26) }}>
            <FieldLabel scale={scale}>{t('support.attachments')}</FieldLabel>
            <View
              style={{
                height: s(55),
                borderRadius: s(16),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: HAIRLINE,
                flexDirection: 'row',
                alignItems: 'center',
                paddingLeft: s(14),
                paddingRight: s(14),
              }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={attachment ? t('support.attached') : t('support.attach')}
                onPress={() => void attach()}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                {attachment ? (
                  <Image source={{ uri: attachment }} contentFit="cover" style={{ width: s(32), height: s(32), borderRadius: s(8) }} />
                ) : (
                  <Image source={ATTACH} contentFit="contain" style={{ width: s(22), height: s(22) }} />
                )}
                <Text style={[styles.attach, { flex: 1, marginLeft: s(12), fontSize: s(15), lineHeight: s(20) }]}>
                  {attachment ? t('support.attached') : t('support.attach')}
                </Text>
              </Pressable>
              {attachment ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t('support.remove')} hitSlop={8} onPress={() => setAttachment(null)}>
                  <Text style={[styles.optional, { fontSize: s(13), lineHeight: s(16) }]}>{t('support.remove')}</Text>
                </Pressable>
              ) : (
                <Text style={[styles.optional, { fontSize: s(13), lineHeight: s(16) }]}>{t('support.optional')}</Text>
              )}
            </View>
          </View>
        </ScrollView>
        <View style={{ paddingTop: s(16), paddingBottom: pinnedBottom(scale, insets.bottom), paddingHorizontal: s(40) }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('support.send')}
            onPress={send}
            style={({ pressed }) => [styles.send, { height: s(51), borderRadius: s(26) }, pressed && styles.pressed]}>
            <Text style={[styles.sendLabel, { fontSize: s(16), lineHeight: s(20) }]}>{t('support.send')}</Text>
          </Pressable>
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
  message: {
    flex: 1,
    textAlignVertical: 'top',
  },
  attach: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  optional: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: OPTIONAL,
  },
  error: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#D4585E',
  },
  send: {
    backgroundColor: palette.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendLabel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  pressed: {
    opacity: 0.86,
  },
});
