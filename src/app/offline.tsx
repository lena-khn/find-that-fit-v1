import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StateBack, StateScreen } from '@/components/state-screen';
import { palette } from '@/constants/colors';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack } from '@/lib/navigation';
import { isOnline } from '@/lib/network';
import { pinnedTop } from '@/lib/screen-gap';

const OFFLINE = require('@/assets/images/states/offline.png');

export default function OfflineScreen() {
  const { t } = useTranslation();
  const { item, name } = useLocalSearchParams<{ item?: string; name?: string }>();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  const retry = () => {
    if (!isOnline()) return;
    router.replace({
      pathname: '/finding-matches',
      params: {
        item: typeof item === 'string' ? item : '',
        name: typeof name === 'string' ? name : '',
      },
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.background, alignItems: 'center' }}>
      <View style={{ width: column, flex: 1 }}>
        <StateScreen
          scale={scale}
          bottomInset={insets.bottom}
          title={t('states.offlineTitle')}
          body={t('states.offlineBody')}
          mark={<Image source={OFFLINE} contentFit="contain" accessible={false} style={{ width: s(52), height: s(52) }} />}
          primary={{ label: t('states.tryAgain'), onPress: retry }}
          secondary={{ label: t('states.openCollections'), onPress: () => router.push('/collections') }}
          header={<StateBack scale={scale} top={pinnedTop(scale, insets.top)} onPress={() => goBack('/detect')} />}
        />
      </View>
    </View>
  );
}
