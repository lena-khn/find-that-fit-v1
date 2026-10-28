import { Image } from '@/components/sharp-image';
import { Platform, Text, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { sf } from '@/constants/fonts';

type PillKind = 'exact' | 'close' | 'similar' | 'dupe' | 'preOwned';

const PILLS: Record<PillKind, { color: string; label: string; source: number; aspect: number }> = {
  exact: { color: '#60BA6A', label: 'matches.exactMatch', source: require('@/assets/images/matches/exact.png'), aspect: 86 / 23 },
  close: { color: '#52B1D9', label: 'matches.closeMatch', source: require('@/assets/images/matches/close.png'), aspect: 86 / 23 },
  similar: { color: '#9EC8FF', label: 'matches.similar', source: require('@/assets/images/matches/similar.png'), aspect: 74 / 23 },
  dupe: { color: '#A972BE', label: 'matches.dupe', source: require('@/assets/images/matches/dupe.png'), aspect: 62 / 23 },
  preOwned: { color: '#A4653E', label: 'common.preOwned', source: require('@/assets/images/matches/pre-owned.png'), aspect: 76 / 23 },
};

export function MatchPill({ kind, height, style }: { kind: PillKind; height: number; style?: StyleProp<ViewStyle> }) {
  const { t } = useTranslation();
  const pill = PILLS[kind];
  const width = height * pill.aspect;
  if (Platform.OS !== 'android') {
    return <Image source={pill.source} contentFit="contain" style={[{ width, height }, style as StyleProp<ImageStyle>]} />;
  }
  const fontSize = height * (11 / 23);
  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: height / 2,
          backgroundColor: pill.color,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: height * (6 / 23),
        },
        style,
      ]}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={{
          fontFamily: sf.medium,
          fontWeight: '400',
          fontSize,
          color: '#FFFFFF',
          textAlign: 'center',
          includeFontPadding: false,
          textAlignVertical: 'center',
        }}>
        {t(pill.label)}
      </Text>
    </View>
  );
}
