import { router, useLocalSearchParams, type Href } from 'expo-router';
import { View } from 'react-native';

import { FirstTimeOffer } from '@/components/first-time-offer';
import { dismissFirstOffer } from '@/lib/first-offer';

export default function FirstTimeOfferScreen() {
  const { name } = useLocalSearchParams<{ name?: string }>();
  const accountName = typeof name === 'string' ? name : '';

  const leave = (href: Href) => {
    dismissFirstOffer();
    router.replace(href);
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <FirstTimeOffer
        onClaim={() => leave('/paywall')}
        onDismiss={() => leave({ pathname: '/choose-plan', params: { name: accountName } })}
      />
    </View>
  );
}
