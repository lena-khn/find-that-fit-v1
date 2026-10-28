import { Image } from '@/components/sharp-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AVATARS, DefaultAvatar } from '@/components/default-avatar';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { centeredInput } from '@/lib/input-text';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';
import { pickProfilePhoto } from '@/lib/photos';
import { getProfile, hydrateProfile, saveProfile, useProfile, usernameTaken, type Profile } from '@/lib/profile';
import { remoteUsernameTaken } from '@/lib/account-data';

const BACK = require('@/assets/images/product/back.png');
const UPLOAD = require('@/assets/images/home/upload.png');
const CHEVRON = require('@/assets/images/home/chevron.png');
const HANDLE = require('@/assets/images/product/handle.png');
const GLOBE = require('@/assets/images/profile/globe.png');

const HAIRLINE = '#EAEAEA';
const MUTED = '#8A8A8A';
const CHEVRON_COLOR = '#787878';
const GREEN = '#60BA6A';
const ERROR = '#D4585E';

const webInput = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

export default function EditProfileScreen() {
  const { t } = useTranslation();
  const saved = useProfile();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [draft, setDraft] = useState<Profile>(saved);
  const [touched, setTouched] = useState(false);
  const [photos, setPhotos] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [remoteTaken, setRemoteTaken] = useState(false);

  useEffect(() => {
    void hydrateProfile();
  }, []);

  useEffect(() => {
    if (!touched) setDraft(saved);
  }, [saved, touched]);

  useEffect(() => {
    if (!confirmed) return;
    const timer = setTimeout(() => goBack('/profile'), 700);
    return () => clearTimeout(timer);
  }, [confirmed]);

  useFocusEffect(
    useCallback(() => {
      const latest = getProfile();
      setDraft((current) => (current.region === latest.region ? current : { ...current, region: latest.region }));
    }, []),
  );

  const patch = (partial: Partial<Profile>) => {
    setTouched(true);
    if (partial.username != null) setRemoteTaken(false);
    setDraft((current) => ({ ...current, ...partial }));
  };

  const usernameError = usernameTaken(draft.username, saved.username) || remoteTaken ? t('edit.usernameTaken') : '';

  const onSave = () => {
    if (confirmed || usernameTaken(draft.username, saved.username) || remoteTaken) return;
    void (async () => {
      if (await remoteUsernameTaken(draft.username, saved.username)) {
        setRemoteTaken(true);
        return;
      }
      const latest = getProfile();
      saveProfile({
        ...draft,
        region: latest.region,
        currencyCode: latest.currencyCode,
        currencySymbol: latest.currencySymbol,
        pushEnabled: latest.pushEnabled,
        plan: latest.plan,
      });
      setConfirmed(true);
    })();
  };

  const uploadPhoto = async () => {
    const uri = await pickProfilePhoto();
    if (!uri) return;
    patch({ photoUri: uri });
    setPhotos(false);
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <View style={{ marginTop: Math.max(insets.top + s(8), s(36)), marginBottom: s(CONTENT_GAP), height: s(34), justifyContent: 'center' }}>
          <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{t('edit.title')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={10}
            onPress={() => goBack('/profile')}
            style={{ position: 'absolute', left: s(16), width: s(28), height: s(28), justifyContent: 'center' }}>
            <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
          </Pressable>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: s(24) }}>
          <View style={{ alignItems: 'center', marginTop: s(2) }}>
            <DefaultAvatar index={draft.avatarIndex} uri={draft.photoUri} size={s(96)} ring={saved.plan !== 'Free'} />
            <Pressable accessibilityRole="button" accessibilityLabel={t('edit.changePhoto')} hitSlop={8} onPress={() => setPhotos(true)}>
              <Text style={[styles.change, { fontSize: s(14), lineHeight: s(18), marginTop: s(14) }]}>{t('edit.changePhoto')}</Text>
            </Pressable>
          </View>

          <Field
            scale={scale}
            label={t('edit.name')}
            value={draft.name}
            onChangeText={(name) => patch({ name })}
            autoCapitalize="words"
            marginTop={s(28)}
          />
          <Field
            scale={scale}
            label={t('edit.username')}
            value={draft.username}
            onChangeText={(username) => patch({ username: username.replace(/^@/, '') })}
            prefix="@"
            autoCapitalize="none"
            marginTop={s(16)}
            error={usernameError}
          />
          <Field
            scale={scale}
            label={t('edit.email')}
            value={draft.email}
            onChangeText={(email) => patch({ email })}
            keyboardType="email-address"
            autoCapitalize="none"
            marginTop={s(16)}
          />
          <Text style={[styles.hint, { fontSize: s(12), lineHeight: s(16), marginTop: s(8), marginHorizontal: s(26) }]}>
            Used for price alerts and receipts.
          </Text>

          <Text style={[styles.label, { fontSize: s(14), lineHeight: s(18), marginTop: s(18), marginLeft: s(26) }]}>{t('edit.region')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('edit.region')}
            onPress={() => router.push('/region')}
            style={{
              marginTop: s(10),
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
            <Image source={GLOBE} contentFit="contain" tintColor="#2A2A2A" style={{ width: s(18), height: s(18) }} />
            <Text style={[styles.inputText, { flex: 1, fontSize: s(15), lineHeight: s(20), marginLeft: s(10) }]} numberOfLines={1}>
              {draft.region}
            </Text>
            <Image source={CHEVRON} contentFit="contain" tintColor={CHEVRON_COLOR} style={{ width: s(8), height: s(13) }} />
          </Pressable>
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
              opacity: usernameError ? 0.4 : 1,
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

      <OptionSheet
        visible={photos}
        title={t('edit.changePhoto')}
        scale={scale}
        width={column}
        bottom={Math.max(s(16), insets.bottom)}
        onClose={() => setPhotos(false)}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: s(16), marginTop: s(24), paddingHorizontal: s(24) }}>
          {AVATARS.map((source, index) => {
            const selected = !draft.photoUri && index === draft.avatarIndex;
            return (
              <Pressable
                key={index}
                accessibilityRole="button"
                accessibilityLabel={t('edit.avatar', { index: index + 1 })}
                accessibilityState={{ selected }}
                onPress={() => {
                  patch({ avatarIndex: index, photoUri: null });
                  setPhotos(false);
                }}
                style={{
                  borderRadius: s(36),
                  borderWidth: selected ? 2 : 0,
                  borderColor: palette.text,
                  padding: selected ? s(3) : 0,
                }}>
                <Image source={source} contentFit="cover" style={{ width: s(64), height: s(64), borderRadius: s(32) }} />
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('edit.upload')}
          onPress={() => void uploadPhoto()}
          style={{
            marginTop: s(28),
            marginHorizontal: s(26),
            height: s(51),
            borderRadius: s(26),
            backgroundColor: palette.text,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: s(8),
          }}>
          <Image source={UPLOAD} contentFit="contain" tintColor={palette.white} style={{ width: s(18), height: s(18) }} />
          <Text style={[styles.save, { fontSize: s(16), lineHeight: s(20) }]}>{t('edit.upload')}</Text>
        </Pressable>
      </OptionSheet>

    </View>
  );
}

function Field({
  scale,
  label,
  value,
  onChangeText,
  prefix,
  marginTop,
  autoCapitalize,
  keyboardType,
  error,
}: {
  scale: number;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  prefix?: string;
  marginTop: number;
  autoCapitalize?: 'none' | 'words';
  keyboardType?: 'email-address';
  error?: string;
}) {
  const s = (value: number) => value * scale;
  return (
    <View style={{ marginTop }}>
      <Text style={[styles.label, { fontSize: s(14), lineHeight: s(18), marginLeft: s(26), marginBottom: s(10) }]}>{label}</Text>
      <View
        style={{
          marginHorizontal: s(26),
          height: s(49),
          borderRadius: s(16),
          backgroundColor: palette.white,
          borderWidth: 1,
          borderColor: error ? ERROR : HAIRLINE,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: s(16),
        }}>
        {prefix ? <Text style={[styles.inputText, centeredInput, { fontSize: s(15) }]}>{prefix}</Text> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          keyboardType={keyboardType}
          underlineColorAndroid="transparent"
          style={[styles.input, centeredInput, { flex: 1, fontSize: s(15) }, webInput]}
        />
      </View>
      {error ? (
        <Text style={[styles.error, { fontSize: s(12), lineHeight: s(16), marginTop: s(6), marginHorizontal: s(26) }]}>{error}</Text>
      ) : null}
    </View>
  );
}

function OptionSheet({
  visible,
  title,
  scale,
  width,
  bottom,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  scale: number;
  width: number;
  bottom: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <Modal visible={visible} onRequestClose={onClose} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlayHost}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.dismiss')} onPress={onClose} style={styles.overlay} />
        <View style={[styles.sheet, { width, borderTopLeftRadius: s(50), borderTopRightRadius: s(50), paddingBottom: bottom + s(20) }]}>
          <View style={{ alignItems: 'center', paddingTop: s(20) }}>
            <Image source={HANDLE} contentFit="fill" style={{ width: s(85), height: s(5) }} />
          </View>
          <Text style={[styles.sheetTitle, { fontSize: s(18), lineHeight: s(24), marginTop: s(24) }]}>{title}</Text>
          {children}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.cancel')}
            onPress={onClose}
            style={{
              marginTop: s(16),
              marginHorizontal: s(26),
              height: s(51),
              borderRadius: s(26),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: '#E4E4E4',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={[styles.cancel, { fontSize: s(16), lineHeight: s(20) }]}>{t('common.cancel')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Check({ size, color = palette.white }: { size: number; color?: string }) {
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
  change: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.text,
  },
  label: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  hint: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: MUTED,
  },
  error: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: ERROR,
  },
  input: {
    padding: 0,
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  inputText: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  save: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  overlayHost: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(70, 70, 70, 0.45)',
  },
  sheet: {
    backgroundColor: palette.white,
  },
  sheetTitle: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  cancel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
});
