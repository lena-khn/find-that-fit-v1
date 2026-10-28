import { Image as ExpoImage, type ImageProps, type ImageSource, type ImageStyle } from 'expo-image';
import { PixelRatio, StyleSheet, type StyleProp } from 'react-native';

export type { ImageProps, ImageSource };

function snapStyle(style: StyleProp<ImageStyle> | undefined) {
  const flat = StyleSheet.flatten(style);
  if (!flat) return style;
  const next: ImageStyle = { ...flat };
  if (typeof next.width === 'number') next.width = PixelRatio.roundToNearestPixel(next.width);
  if (typeof next.height === 'number') next.height = PixelRatio.roundToNearestPixel(next.height);
  return next;
}

function usesUri(source: ImageProps['source']) {
  if (!source || typeof source === 'number') return false;
  if (typeof source === 'string') return true;
  if (Array.isArray(source)) return source.some((item) => !!item && typeof item === 'object' && 'uri' in item && !!item.uri);
  return 'uri' in source && !!source.uri;
}

export function Image({ allowDownscaling, source, style, ...props }: ImageProps) {
  return (
    <ExpoImage
      allowDownscaling={allowDownscaling ?? usesUri(source)}
      source={source}
      style={snapStyle(style)}
      {...props}
    />
  );
}
