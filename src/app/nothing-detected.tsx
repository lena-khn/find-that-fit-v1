import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StateBack, StateScreen } from '@/components/state-screen';
import { palette } from '@/constants/colors';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack } from '@/lib/navigation';
import { presentPhotoLibrary } from '@/lib/search-photo';
import { pinnedTop } from '@/lib/screen-gap';

const PLACEHOLDER = '#B4B4B4';
const ALERT = require('@/assets/images/states/error.png');

export default function NothingDetectedScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  return (
    <View style={{ flex: 1, backgroundColor: palette.background, alignItems: 'center' }}>
      <View style={{ width: column, flex: 1 }}>
        <StateScreen
          scale={scale}
          bottomInset={insets.bottom}
          title={t('states.noneTitle')}
          body={t('states.noneBody')}
          mark={
            <View
              accessible={false}
              style={{
                width: s(92),
                height: s(90),
                borderRadius: s(18),
                backgroundColor: PLACEHOLDER,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Image source={ALERT} contentFit="contain" accessible={false} style={{ width: s(32), height: s(32) }} />
            </View>
          }
          primary={{ label: t('states.anotherPhoto'), onPress: () => void presentPhotoLibrary() }}
          secondary={{ label: t('states.adjustPhoto'), onPress: () => router.push('/adjust-photo') }}
          header={<StateBack scale={scale} top={pinnedTop(scale, insets.top)} onPress={() => goBack('/adjust-photo')} />}
        />
      </View>
    </View>
  );
}
