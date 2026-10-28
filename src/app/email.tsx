import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from '@/components/sharp-image';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { FieldLabel, NOTE, SettingsHeader, SavedButton, TextField } from '@/components/settings/ui';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';
import { getProfile, hydrateProfile, saveProfile, useProfile } from '@/lib/profile';

const LOCK = require('@/assets/images/login/lock.png');
const EYE = require('@/assets/images/login/eye.png');
const EYE_OFF = require('@/assets/images/login/eye-off.png');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EmailScreen() {
  const { t } = useTranslation();
  const profile = useProfile();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [next, setNext] = useState('');
  const [password, setPassword] = useState('');
  const [hidden, setHidden] = useState(true);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    void hydrateProfile();
  }, []);

  useEffect(() => {
    if (!confirmed) return;
    const timer = setTimeout(() => goBack('/settings'), 700);
    return () => clearTimeout(timer);
  }, [confirmed]);

  const save = () => {
    if (confirmed) return;
    const email = next.trim();
    if (!EMAIL.test(email)) {
      setError(t('email.invalid'));
      return;
    }
    if (!password.trim()) {
      setError(t('email.needPassword'));
      return;
    }
    setError('');
    saveProfile({ ...getProfile(), email });
    setConfirmed(true);
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <SettingsHeader title={t('email.title')} scale={scale} top={Math.max(insets.top + s(8), s(36))} below={s(CONTENT_GAP)} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: s(24) }}>
          <View style={{ marginTop: s(8), marginHorizontal: s(26) }}>
            <FieldLabel scale={scale}>{t('email.current')}</FieldLabel>
            <View
              style={{
                height: s(51),
                borderRadius: s(16),
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: '#EAEAEA',
                justifyContent: 'center',
                paddingHorizontal: s(14),
              }}>
              <Text style={[styles.value, { fontSize: s(15), lineHeight: s(20) }]}>{profile.email}</Text>
            </View>
          </View>

          <View style={{ marginTop: s(22), marginHorizontal: s(26) }}>
            <FieldLabel scale={scale}>{t('email.next')}</FieldLabel>
            <TextField
              scale={scale}
              value={next}
              onChangeText={setNext}
              placeholder={t('email.placeholder')}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="off"
            />
          </View>

          <View style={{ marginTop: s(22), marginHorizontal: s(26) }}>
            <FieldLabel scale={scale}>{t('email.password')}</FieldLabel>
            <TextField
              scale={scale}
              icon={LOCK}
              value={password}
              onChangeText={setPassword}
              placeholder={t('email.confirm')}
              secureTextEntry={hidden}
              autoCapitalize="none"
              autoComplete="off"
              trailing={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={hidden ? t('common.showPassword') : t('common.hidePassword')}
                  hitSlop={8}
                  onPress={() => setHidden((current) => !current)}>
                  <Image source={hidden ? EYE_OFF : EYE} contentFit="contain" style={{ width: s(22), height: s(22) }} />
                </Pressable>
              }
            />
            <Text style={[styles.helper, { fontSize: s(12), lineHeight: s(16), marginTop: s(12) }]}>
              {t('email.helper')}
            </Text>
          </View>

          <View
            style={{
              marginTop: s(16),
              marginHorizontal: s(22),
              borderRadius: s(14),
              backgroundColor: NOTE,
              paddingHorizontal: s(14),
              paddingVertical: s(12),
            }}>
            <Text style={[styles.note, { fontSize: s(13), lineHeight: s(18) }]}>
              {t('email.note')}
            </Text>
          </View>
          {error ? (
            <Text style={[styles.error, { fontSize: s(12), lineHeight: s(16), marginTop: s(10), marginHorizontal: s(26) }]}>{error}</Text>
          ) : null}
        </ScrollView>
        <View style={{ paddingTop: s(16), paddingBottom: pinnedBottom(scale, insets.bottom), paddingHorizontal: s(40) }}>
          <SavedButton scale={scale} label={t('email.save')} confirmed={confirmed} onPress={save} />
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
  value: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  helper: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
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
