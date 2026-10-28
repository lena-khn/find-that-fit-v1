import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { OnboardingFrame } from '@/components/onboarding-frame';

export default function OnboardingScreen() {
  const { t } = useTranslation();

  return (
    <OnboardingFrame
      hero={
        Platform.OS === 'android'
          ? require('@/assets/images/onboarding/collage-android.png')
          : require('@/assets/images/onboarding/collage.png')
      }
      lead={t('onboarding.photoLead')}
      strong={t('onboarding.photoStrong')}
      body={t('onboarding.photoBody')}
      step={0}
      action={t('onboarding.next')}
      onAction={() => router.push('/onboarding-2')}
    />
  );
}
