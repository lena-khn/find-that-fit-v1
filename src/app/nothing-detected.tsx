import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StateBack, StateScreen } from '@/components/state-screen';
import { palette } from '@/constants/colors';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { track } from '@/lib/analytics';
import { goBack } from '@/lib/navigation';
import { presentPhotoLibrary, useSearchPhoto } from '@/lib/search-photo';
import { pinnedTop } from '@/lib/screen-gap';

const PLACEHOLDER = '#B4B4B4';
const WELL = '#D8D6D1';
const ALERT = require('@/assets/images/states/error.png');

const STATUS = {
  no_item_detected: { title: 'states.noItemTitle', body: 'states.noItemBody', event: 'analysis_no_item' },
  item_not_relevant: { title: 'states.notRelevantTitle', body: 'states.notRelevantBody', event: 'analysis_not_relevant' },
  low_quality: { title: 'states.lowQualityTitle', body: 'states.lowQualityBody', event: 'analysis_low_quality' },
} as const;

export default function NothingDetectedScreen() {
  const { t } = useTranslation();
  const { status } = useLocalSearchParams<{ status?: string | string[] }>();
  const photo = useSearchPhoto();
  const raw = Array.isArray(status) ? status[0] : status;
  const kind = raw === 'item_not_relevant' || raw === 'low_quality' || raw === 'no_item_detected' ? raw : null;
  const copy = kind ? STATUS[kind] : null;
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const title = copy ? t(copy.title) : t('states.noneTitle');
  const body = copy ? t(copy.body) : t('states.noneBody');

  useEffect(() => {
    if (copy) track(copy.event);
  }, [copy]);

  return (
    <View style={{ flex: 1, backgroundColor: palette.background, alignItems: 'center' }}>
      <View style={{ width: column, flex: 1 }}>
        <StateScreen
          scale={scale}
          bottomInset={insets.bottom}
          title={title}
          body={body}
          mark={
            copy ? (
              photo ? (
                <Image
                  source={{ uri: photo }}
                  contentFit="cover"
                  accessibilityLabel={t('scan.photo')}
                  style={{ width: s(92), height: s(112), borderRadius: s(18) }}
                />
              ) : (
                <View accessible={false} style={{ width: s(92), height: s(112), borderRadius: s(18), backgroundColor: WELL }} />
              )
            ) : (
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
            )
          }
          primary={{
            label: t('states.anotherPhoto'),
            onPress: () => (copy ? router.replace('/scan') : void presentPhotoLibrary()),
          }}
          secondary={{ label: t('states.adjustPhoto'), onPress: () => router.push('/adjust-photo') }}
          header={<StateBack scale={scale} top={pinnedTop(scale, insets.top)} onPress={() => goBack('/adjust-photo')} />}
        />
      </View>
    </View>
  );
}
