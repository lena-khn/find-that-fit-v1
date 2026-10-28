import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AnalyzingMark } from '@/components/analyzing-mark';
import { StateBack, StateScreen } from '@/components/state-screen';
import { palette } from '@/constants/colors';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack, returnTo } from '@/lib/navigation';
import { pinnedTop } from '@/lib/screen-gap';

const KNIT = require('@/assets/images/detect/knit.png');
const CROP = require('@/assets/images/states/crop.png');
const SHARP = require('@/assets/images/states/sharp.png');
const SHIRT = require('@/assets/images/states/shirt.png');

export default function NoMatchesScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  return (
    <View style={{ flex: 1, backgroundColor: palette.background, alignItems: 'center' }}>
      <View style={{ width: column, flex: 1 }}>
        <StateScreen
          scale={scale}
          bottomInset={insets.bottom}
          title={t('states.noMatchTitle')}
          body={t('states.noMatchBody')}
          mark={<AnalyzingMark width={s(78)} />}
          rows={[
            { icon: CROP, label: t('states.tipCrop') },
            { icon: SHARP, label: t('states.tipSharp') },
            { icon: SHIRT, label: t('states.tipResale') },
          ]}
          primary={{
            label: t('states.similar'),
            onPress: () => router.push({ pathname: '/results', params: { tab: 'similar' } }),
          }}
          secondary={{ label: t('states.adjustCrop'), onPress: () => router.push('/adjust-photo') }}
          header={
            <StateBack
              scale={scale}
              top={pinnedTop(scale, insets.top)}
              onPress={() => goBack('/detect')}
              title={t('matches.title')}
              trailing={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('analyze.itemsFound', { count: 3 })}
                  onPress={() => returnTo('/detect')}
                  style={{
                    width: s(34),
                    height: s(34),
                    borderRadius: s(8),
                    overflow: 'hidden',
                    backgroundColor: '#B4B4B4',
                  }}>
                  <Image source={KNIT} contentFit="cover" style={{ width: s(34), height: s(34) }} />
                </Pressable>
              }
            />
          }
        />
      </View>
    </View>
  );
}
