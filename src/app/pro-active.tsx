import { Image } from '@/components/sharp-image';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StateScreen } from '@/components/state-screen';
import { palette } from '@/constants/colors';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { openPlanHome } from '@/lib/navigation';

const BOLT = require('@/assets/images/states/bolt.png');
const SEARCH = require('@/assets/images/states/benefit-search.png');
const STORES = require('@/assets/images/states/benefit-stores.png');
const ALERTS = require('@/assets/images/states/benefit-alerts.png');
const COLLECTIONS = require('@/assets/images/states/benefit-collections.png');
const FILTERS = require('@/assets/images/states/benefit-filters.png');

export default function ProActiveScreen() {
  const { t } = useTranslation();
  const { period } = useLocalSearchParams<{ period?: string }>();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const navigation = useNavigation();
  const yearly = period !== 'monthly';

  const startSearching = () => {
    router.push('/scan');
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.background, alignItems: 'center' }}>
      <View style={{ width: column, flex: 1 }}>
        <StateScreen
          scale={scale}
          topInset={insets.top}
          bottomInset={insets.bottom}
          title={t('states.proTitle')}
          body={t(yearly ? 'states.proYearly' : 'states.proMonthly')}
          mark={<Image source={BOLT} contentFit="contain" accessible={false} style={{ width: s(48), height: s(62) }} />}
          rows={[
            { icon: SEARCH, label: t('states.benefitSearch'), iconSize: 16 },
            { icon: STORES, label: t('states.benefitStores'), iconSize: 16 },
            { icon: ALERTS, label: t('states.benefitAlerts'), iconSize: 16 },
            { icon: COLLECTIONS, label: t('states.benefitCollections'), iconSize: 16 },
            { icon: FILTERS, label: t('states.benefitFilters'), iconSize: 16 },
          ]}
          primary={{ label: t('states.startSearching'), onPress: startSearching }}
          secondary={{ label: t('states.goHome'), onPress: () => openPlanHome(navigation) }}
        />
      </View>
    </View>
  );
}
