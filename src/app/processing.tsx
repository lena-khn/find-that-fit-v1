import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { usePhoneFrame } from '@/hooks/use-phone-frame';

export default function ProcessingScreen() {
  const { t } = useTranslation();
  const { insets } = usePhoneFrame();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingHorizontal: Math.max(24, insets.left, insets.right),
      }}>
      <Text>{t('common.processing')}</Text>
    </View>
  );
}
