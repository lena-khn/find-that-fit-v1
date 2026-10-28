import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { SplashMark, SPLASH_DURATION_MS } from '@/components/splash-mark';
import { palette } from '@/constants/colors';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { hasSession, isPasswordResetPending } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase';

const LOGO_WIDTH = 218;
const LOGO_ASSET_WIDTH = 219;
const LOGO_ASSET_HEIGHT = 132;

export default function SplashScreen() {
  const { scale } = usePhoneFrame();

  useEffect(() => {
    const timeout = setTimeout(() => {
      router.replace(
        isSupabaseConfigured() && isPasswordResetPending()
          ? '/reset-new-password'
          : isSupabaseConfigured() && hasSession()
            ? '/home'
            : '/onboarding',
      );
    }, SPLASH_DURATION_MS);

    return () => clearTimeout(timeout);
  }, []);

  const logoWidth = LOGO_WIDTH * scale;

  return (
    <View style={styles.screen}>
      <SplashMark width={logoWidth} height={logoWidth * (LOGO_ASSET_HEIGHT / LOGO_ASSET_WIDTH)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
