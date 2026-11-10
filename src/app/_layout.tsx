import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { SessionGuard } from '@/components/session-guard';
import { palette } from '@/constants/colors';
import { sfProFonts } from '@/constants/fonts';

import '@/global.css';
import '@/i18n';
import { pullAccount } from '@/lib/account-data';
import { hasSession, hydrateSession } from '@/lib/auth';
import { hydrateProfile } from '@/lib/profile';
import { hydrateIntro } from '@/lib/intro';
import { hydrateRecentSearches } from '@/lib/recent-searches';
import { refreshSearchAllowance } from '@/lib/pipeline-service';
import { hydrateSearchQuota } from '@/lib/search-quota';
import { isSupabaseConfigured } from '@/lib/supabase';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: palette.background,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(sfProFonts);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palette.background);
    void (async () => {
      await Promise.all([hydrateProfile(), hydrateSearchQuota(), hydrateIntro(), hydrateRecentSearches()]);
      await hydrateSession();
      if (isSupabaseConfigured() && hasSession()) {
        await pullAccount();
        await refreshSearchAllowance();
      }
      setReady(true);
    })();
  }, []);

  if ((!fontsLoaded && !fontError) || !ready) {
    return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  }

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="dark" />
      <SessionGuard />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: Platform.OS === 'web' ? 'none' : 'fade',
          contentStyle: { backgroundColor: palette.background },
        }}
      />
    </ThemeProvider>
  );
}
