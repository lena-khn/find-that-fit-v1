import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { HomeTabBar } from '@/components/home/tab-bar';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { pinnedBottom } from '@/lib/screen-gap';

export default function SeeAllScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const tabBottom = pinnedBottom(scale, insets.bottom);

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center' }}>
      <View style={{ width: column, flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>{t('common.seeAll')}</Text>
        <HomeTabBar scale={scale} bottom={tabBottom} active="home" />
      </View>
    </View>
  );
}
