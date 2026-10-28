import { Image } from '@/components/sharp-image';
import { type Href } from 'expo-router';
import { type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { centeredInput } from '@/lib/input-text';
import { goBack } from '@/lib/navigation';

const BACK = require('@/assets/images/product/back.png');

export const HAIRLINE = '#EAEAEA';
export const GREEN = '#60BA6A';
export const MUTED = '#8A8A8A';
export const PLACEHOLDER = '#B0B0B0';
export const NOTE = '#E6E5E2';
export const RING = '#C8C8C8';

export const webInput = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

export function SettingsHeader({
  title,
  scale,
  top,
  fallback = '/settings',
  below = 0,
}: {
  title: string;
  scale: number;
  top: number;
  fallback?: Href;
  below?: number;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <View style={{ marginTop: top, marginBottom: below, height: s(34), justifyContent: 'center' }}>
      <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{title}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        hitSlop={10}
        onPress={() => goBack(fallback)}
        style={{ position: 'absolute', left: s(16), width: s(28), height: s(28), justifyContent: 'center' }}>
        <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
      </Pressable>
    </View>
  );
}

export function Check({ size, color }: { size: number; color: string }) {
  return (
    <View
      style={{
        width: size,
        height: size * 0.55,
        borderLeftWidth: Math.max(1.5, size * 0.16),
        borderBottomWidth: Math.max(1.5, size * 0.16),
        borderColor: color,
        transform: [{ rotate: '-45deg' }],
        marginTop: -size * 0.12,
      }}
    />
  );
}

export function SavedButton({
  scale,
  label,
  confirmed,
  onPress,
}: {
  scale: number;
  label: string;
  confirmed: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const saved = t('common.saved');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={confirmed ? saved : label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { height: s(51), borderRadius: s(26), gap: s(8) },
        pressed && !confirmed && styles.pressed,
      ]}>
      <Text style={[styles.buttonLabel, { fontSize: s(16), lineHeight: s(20) }]}>{confirmed ? saved : label}</Text>
      {confirmed ? (
        <View
          style={{
            width: s(18),
            height: s(18),
            borderRadius: s(9),
            backgroundColor: GREEN,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Check size={s(8)} color={palette.white} />
        </View>
      ) : null}
    </Pressable>
  );
}

export function FieldLabel({ scale, children }: { scale: number; children: string }) {
  const s = (value: number) => value * scale;
  return <Text style={[styles.label, { fontSize: s(14), lineHeight: s(18), marginBottom: s(8) }]}>{children}</Text>;
}

export function TextField({
  scale,
  icon,
  trailing,
  style,
  ...input
}: TextInputProps & {
  scale: number;
  icon?: number;
  trailing?: ReactNode;
}) {
  const s = (value: number) => value * scale;
  return (
    <View
      style={{
        height: s(51),
        borderRadius: s(16),
        backgroundColor: palette.white,
        borderWidth: 1,
        borderColor: HAIRLINE,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: s(14),
      }}>
      {icon ? <Image source={icon} contentFit="contain" style={{ width: s(18), height: s(18), marginRight: s(10) }} /> : null}
      <TextInput
        placeholderTextColor={PLACEHOLDER}
        autoCorrect={false}
        underlineColorAndroid="transparent"
        style={[styles.input, centeredInput, { flex: 1, fontSize: s(15) }, webInput, style]}
        {...input}
      />
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  label: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  input: {
    padding: 0,
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.text,
  },
  button: {
    backgroundColor: palette.text,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  pressed: {
    opacity: 0.86,
  },
});
