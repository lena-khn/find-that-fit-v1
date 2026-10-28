import { useTranslation } from 'react-i18next';

import { LegalScreen } from '@/components/settings/legal';

export default function TermsScreen() {
  const { t } = useTranslation();
  const blocks = [
    { heading: t('legal.using'), body: t('legal.usingBody') },
    { heading: t('legal.show'), body: t('legal.showBody') },
    { heading: t('legal.shopping'), body: t('legal.shoppingBody') },
    { heading: t('legal.pro'), body: t('legal.proBody') },
    { heading: t('legal.fair'), body: t('legal.fairBody') },
    { heading: t('legal.changes'), body: t('legal.changesBody') },
  ];

  return (
    <LegalScreen
      title={t('legal.termsTitle')}
      intro={t('legal.termsIntro')}
      updated={t('legal.updated')}
      blocks={blocks}
    />
  );
}
