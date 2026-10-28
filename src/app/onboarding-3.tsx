import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { OnboardingFrame } from '@/components/onboarding-frame';

export default function OnboardingThreeScreen() {
  const { t } = useTranslation();

  return (
    <OnboardingFrame
      hero={
        Platform.OS === 'android'
          ? require('@/assets/images/onboarding/matches-android.png')
          : require('@/assets/images/onboarding/matches.png')
      }
      lead={t('onboarding.matchLead')}
      strong={t('onboarding.matchStrong')}
      body={t('onboarding.matchBody')}
      step={2}
      compactHero
      action={t('onboarding.start')}
      onAction={() => router.push('/welcome')}
    />
  );
}
