import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { pinnedBottom } from '@/lib/screen-gap';

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const { scale, frameWidth, originX, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <Image
        source={require('@/assets/images/welcome/bg.png')}
        contentFit="cover"
        contentPosition="top"
        accessible={false}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }}>
        <View
          style={[
            styles.card,
            {
              width: frameWidth - s(30),
              marginLeft: originX + s(15),
              marginBottom: pinnedBottom(scale, insets.bottom),
              borderRadius: s(40),
              paddingTop: s(28),
              paddingBottom: s(16),
              paddingHorizontal: s(20),
            },
          ]}>
          <Image
            source={require('@/assets/images/welcome/logo.png')}
            contentFit="contain"
            accessibilityLabel="FindThatFit"
            style={{ width: s(164), height: s(164) * (94 / 157) }}
          />
          <Text style={[styles.subtitle, { marginTop: s(20), fontSize: s(13), lineHeight: s(18) }]}>
            {t('welcome.subtitle')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/create-account')}
            style={({ pressed }) => [
              styles.primary,
              {
                marginTop: s(24),
                height: s(50),
                borderRadius: s(25),
              },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.primaryLabel, { fontSize: s(16) }]}>{t('welcome.create')}</Text>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: s(12), marginTop: s(12), alignSelf: 'stretch' }}>
            <SocialButton
              label={t('common.google')}
              icon={require('@/assets/images/welcome/google.png')}
              iconWidth={24}
              iconHeight={24 * (93 / 94)}
              scale={scale}
            />
            <SocialButton
              label={t('common.apple')}
              icon={require('@/assets/images/welcome/apple.png')}
              iconWidth={22}
              iconHeight={24}
              scale={scale}
            />
          </View>
          <View style={[styles.loginRow, { marginTop: s(20), gap: s(4) }]}>
            <Text style={[styles.loginText, { fontSize: s(16), lineHeight: s(22) }]}>{t('welcome.haveAccount')}</Text>
            <Pressable accessibilityRole="link" onPress={() => router.push('/login')} hitSlop={8}>
              <Text style={[styles.loginLink, { fontSize: s(16), lineHeight: s(22) }]}>{t('welcome.login')}</Text>
            </Pressable>
          </View>
          <Text style={[styles.legal, { marginTop: s(8), fontSize: s(12), lineHeight: s(16) }]}>{t('welcome.legal')}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function SocialButton({
  label,
  icon,
  iconWidth,
  iconHeight,
  scale,
}: {
  label: string;
  icon: number;
  iconWidth: number;
  iconHeight: number;
  scale: number;
}) {
  const s = (value: number) => value * scale;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {}}
      style={({ pressed }) => [
        styles.social,
        {
          flex: 1,
          height: s(48),
          borderRadius: s(24),
          gap: s(8),
          borderWidth: 1,
        },
        pressed && styles.pressed,
      ]}>
      <Image
        source={icon}
        contentFit="contain"
        accessible={false}
        style={{ width: iconWidth * scale, height: iconHeight * scale }}
      />
      <Text style={[styles.socialLabel, { fontSize: s(16) }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#111111',
  },
  card: {
    backgroundColor: palette.white,
    alignItems: 'center',
    ...Platform.select({
      web: {
        boxShadow: '1px 3px 5px rgba(0, 0, 0, 0.1)',
      },
      default: {
        shadowColor: '#000000',
        shadowOffset: { width: 1, height: 3 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 2,
      },
    }),
  },
  subtitle: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: '#8A8A8A',
    fontWeight: '400',
  },
  primary: {
    alignSelf: 'stretch',
    backgroundColor: palette.logo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  social: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.white,
    borderColor: palette.textSubtle,
  },
  socialLabel: {
    fontFamily: sf.medium,
    color: palette.text,
    fontWeight: '400',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  loginText: {
    fontFamily: sf.regular,
    color: '#8A8A8A',
    fontWeight: '400',
  },
  loginLink: {
    fontFamily: sf.semibold,
    color: '#000000',
    fontWeight: '400',
  },
  legal: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: '#A3A3A3',
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
});
