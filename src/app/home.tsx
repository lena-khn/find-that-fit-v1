import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { HomeView } from '@/components/home/home-view';
import { palette } from '@/constants/colors';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { useNotices } from '@/lib/inbox';
import { getProfile, hydrateProfile, saveProfile, useProfile } from '@/lib/profile';

export default function HomeScreen() {
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const { name, preview } = useLocalSearchParams<{ name?: string; preview?: string }>();
  const paramName = typeof name === 'string' ? name.trim() : '';

  const profile = useProfile();
  const notices = useNotices();
  const hasUnread = profile.plan !== 'Free' && notices.some((item) => item.unread);
  const [filled, setFilled] = useState(preview === 'filled');

  useEffect(() => {
    let active = true;
    void (async () => {
      await hydrateProfile();
      if (!active || !paramName) return;
      saveProfile({ ...getProfile(), name: paramName });
    })();
    return () => {
      active = false;
    };
  }, [paramName]);

  return (
    <View style={{ flex: 1, backgroundColor: palette.background, alignItems: 'center' }}>
      <View style={{ width: column, flex: 1 }}>
        <HomeView
          scale={scale}
          topInset={insets.top}
          bottomInset={insets.bottom}
          name={profile.name}
          avatarIndex={profile.avatarIndex}
          avatarUri={profile.photoUri}
          filled={filled}
          hasUnread={hasUnread}
          onTogglePreview={() => setFilled((current) => !current)}
        />
      </View>
    </View>
  );
}
