import { Image } from '@/components/sharp-image';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';

const BOLT = require('@/assets/images/home/bolt.png');
const CHEVRON = require('@/assets/images/home/chevron.png');

const GOLD = '#FFBB00';
const CARD = '#2A2A2A';

const bannerFill = Platform.select({
  web: {
    backgroundImage: 'linear-gradient(90deg, rgba(18,18,18,0.11) 0%, rgba(120,120,120,0.11) 100%)',
  },
  default: {
    experimental_backgroundImage: 'linear-gradient(90deg, rgba(18,18,18,0.11) 0%, rgba(120,120,120,0.11) 100%)',
  },
}) as ViewStyle;

/** Home search-banner pill. Use this for free-plan and Go Pro pills. */
export function ProBanner({
  scale,
  label,
  action,
  underline = false,
  onPress,
  trailing,
  marginTop = 0,
  marginHorizontal,
  accessibilityLabel,
}: {
  scale: number;
  label: string;
  action?: string;
  underline?: boolean;
  onPress?: () => void;
  trailing?: ReactNode;
  marginTop?: number;
  marginHorizontal: number;
  accessibilityLabel?: string;
}) {
  const s = (value: number) => value * scale;
  const content = (
    <>
      <View
        style={{
          width: s(45),
          height: s(45),
          borderRadius: s(23),
          backgroundColor: CARD,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Image source={BOLT} contentFit="contain" style={{ width: s(16), height: s(22) }} />
      </View>
      <View style={{ flex: 1, marginLeft: s(12), marginRight: s(8) }}>
        <Text style={[styles.label, { fontSize: s(13), lineHeight: s(16) }]} numberOfLines={2}>
          {label}
        </Text>
        {action ? (
          <Text
            style={[
              styles.action,
              {
                fontSize: s(14),
                lineHeight: s(18),
                marginTop: s(1),
                borderBottomWidth: underline ? Math.max(1, s(2)) : 0,
              },
            ]}>
            {action}
          </Text>
        ) : null}
      </View>
      {trailing === undefined ? (
        <Image source={CHEVRON} contentFit="contain" style={{ width: s(8), height: s(14) }} />
      ) : (
        trailing
      )}
    </>
  );

  const shell = [
    styles.banner,
    bannerFill,
    {
      marginTop,
      marginHorizontal,
      minHeight: s(59),
      borderRadius: s(30),
      paddingLeft: s(7),
      paddingRight: s(16),
      paddingVertical: s(7),
    },
  ];

  if (onPress) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? action ?? label} onPress={onPress} style={shell}>
        {content}
      </Pressable>
    );
  }

  return <View style={shell}>{content}</View>;
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.background,
    borderWidth: 0.5,
    borderColor: palette.text,
  },
  label: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.textSubtle,
  },
  action: {
    alignSelf: 'flex-start',
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.textMuted,
    borderBottomColor: GOLD,
  },
});
