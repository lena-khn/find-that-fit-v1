import { useTranslation } from 'react-i18next';

import { LegalScreen } from '@/components/settings/legal';

export default function PrivacyScreen() {
  const { t } = useTranslation();
  const blocks = [
    { heading: t('legal.photos'), body: t('legal.photosBody') },
    { heading: t('legal.account'), body: t('legal.accountBody') },
    { heading: t('legal.personalised'), body: t('legal.personalisedBody') },
    { heading: t('legal.share'), body: t('legal.shareBody') },
    { heading: t('legal.controls'), body: t('legal.controlsBody') },
    { heading: t('legal.children'), body: t('legal.childrenBody') },
  ];

  return (
    <LegalScreen
      title={t('legal.privacyTitle')}
      intro={t('legal.privacyIntro')}
      updated={t('legal.updated')}
      blocks={blocks}
    />
  );
}
