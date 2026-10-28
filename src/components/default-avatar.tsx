import { Image } from '@/components/sharp-image';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

const RING = '#FFBB00';

export const AVATARS = [
  require('@/assets/images/avatars/1.png'),
  require('@/assets/images/avatars/2.png'),
  require('@/assets/images/avatars/3.png'),
  require('@/assets/images/avatars/4.png'),
  require('@/assets/images/avatars/5.png'),
  require('@/assets/images/avatars/6.png'),
  require('@/assets/images/avatars/7.png'),
] as const;

export function DefaultAvatar({
  index,
  size,
  uri,
  ring = false,
}: {
  index: number;
  size: number;
  uri?: string | null;
  ring?: boolean;
}) {
  const { t } = useTranslation();
  const source = uri ? { uri } : (AVATARS[index] ?? AVATARS[0]);
  if (!ring) {
    return (
      <Image
        source={source}
        contentFit="cover"
        accessibilityLabel={t('common.profile')}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  }
  const stroke = Math.max(2, Math.round(size * 0.065));
  const gap = Math.max(2, Math.round(size * 0.045));
  const inner = size - (stroke + gap) * 2;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: stroke,
        borderColor: RING,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Image
        source={source}
        contentFit="cover"
        accessibilityLabel={t('common.profile')}
        style={{ width: inner, height: inner, borderRadius: inner / 2 }}
      />
    </View>
  );
}
