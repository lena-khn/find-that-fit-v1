import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { OnboardingFrame } from '@/components/onboarding-frame';

const HERO_RATIO = 331 / 371;

export default function OnboardingTwoScreen() {
  const { t } = useTranslation();

  return (
    <OnboardingFrame
      hero={require('@/assets/images/onboarding/items.png')}
      heroRatio={HERO_RATIO}
      lead={t('onboarding.itemLead')}
      strong={t('onboarding.itemStrong')}
      body={t('onboarding.itemBody')}
      step={1}
      action={t('onboarding.next')}
      onAction={() => router.push('/onboarding-3')}
    />
  );
}
