import { Image } from '@/components/sharp-image';
import { View } from 'react-native';

const MARK = require('@/assets/images/analyzing/mark.png');
const ASSET_WIDTH = 548;
const ASSET_HEIGHT = 350;

type AnalyzingMarkProps = {
  width: number;
};

export function AnalyzingMark({ width }: AnalyzingMarkProps) {
  const height = width * (ASSET_HEIGHT / ASSET_WIDTH);

  return (
    <View style={{ width, height }} accessibilityRole="image" accessibilityLabel="FindThatFit">
      <Image source={MARK} contentFit="contain" style={{ width, height }} />
    </View>
  );
}
