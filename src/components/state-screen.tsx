import { Image, type ImageSource } from '@/components/sharp-image';
import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { CONTENT_GAP, pinnedBottom, pinnedTop } from '@/lib/screen-gap';

const BODY = '#8A8A8A';
const STROKE = '#E4E4E4';
const BACK = require('@/assets/images/analyzing/back.png');

export type StateAction = {
  label: string;
  onPress: () => void;
};

export type StateRow = {
  icon: ImageSource;
  label: string;
  iconSize?: number;
};

export function StateBack({
  scale,
  top,
  onPress,
  title,
  trailing,
}: {
  scale: number;
  top: number;
  onPress: () => void;
  title?: string;
  trailing?: ReactNode;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <View style={{ paddingTop: top, paddingBottom: s(CONTENT_GAP) }}>
      <View style={{ height: s(34), justifyContent: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          hitSlop={12}
          onPress={onPress}
          style={{ position: 'absolute', left: s(18), zIndex: 1 }}>
          <Image source={BACK} contentFit="contain" style={{ width: s(24), height: s(24) }} />
        </Pressable>
        {title ? <Text style={[styles.headerTitle, { fontSize: s(17), lineHeight: s(22) }]}>{title}</Text> : null}
        {trailing ? <View style={{ position: 'absolute', right: s(18) }}>{trailing}</View> : null}
      </View>
    </View>
  );
}

export function StateButtons({
  scale,
  primary,
  secondary,
  paddingTop,
  paddingBottom,
}: {
  scale: number;
  primary: StateAction;
  secondary: StateAction;
  paddingTop: number;
  paddingBottom: number;
}) {
  const s = (value: number) => value * scale;
  return (
    <View style={{ paddingTop, paddingBottom, paddingHorizontal: s(40), gap: s(8) }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={primary.label}
        onPress={primary.onPress}
        style={({ pressed }) => [styles.button, { height: s(51), borderRadius: s(26), backgroundColor: palette.text }, pressed && styles.pressed]}>
        <Text style={[styles.primaryLabel, { fontSize: s(16), lineHeight: s(20) }]}>{primary.label}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={secondary.label}
        onPress={secondary.onPress}
        style={({ pressed }) => [
          styles.button,
          { height: s(51), borderRadius: s(26), backgroundColor: palette.white, borderWidth: 1, borderColor: STROKE },
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.secondaryLabel, { fontSize: s(16), lineHeight: s(20) }]}>{secondary.label}</Text>
      </Pressable>
    </View>
  );
}

export function StateScreen({
  scale,
  topInset = 0,
  bottomInset,
  title,
  body,
  mark,
  rows,
  primary,
  secondary,
  header,
}: {
  scale: number;
  topInset?: number;
  bottomInset: number;
  title: string;
  body: string;
  mark: ReactNode;
  rows?: StateRow[];
  primary: StateAction;
  secondary: StateAction;
  header?: ReactNode;
}) {
  const s = (value: number) => value * scale;
  return (
    <View style={styles.screen}>
      {header}
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingTop: header ? 0 : pinnedTop(scale, topInset),
          paddingBottom: s(8),
        }}>
        <View style={{ alignItems: 'center' }}>{mark}</View>
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          style={[styles.title, { fontSize: s(26), lineHeight: s(32), marginTop: s(22), marginHorizontal: s(28) }]}>
          {title}
        </Text>
        <Text style={[styles.body, { fontSize: s(14), lineHeight: s(20), marginTop: s(10), marginHorizontal: s(36) }]}>{body}</Text>
        {rows ? (
          <View style={{ marginTop: s(22), gap: s(10) }}>
            {rows.map((row) => (
              <View
                key={row.label}
                style={{
                  marginHorizontal: s(24),
                  minHeight: s(52),
                  borderRadius: s(16),
                  backgroundColor: palette.white,
                  paddingHorizontal: s(16),
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: s(12),
                }}>
                <Image
                  source={row.icon}
                  contentFit="contain"
                  accessible={false}
                  style={{ width: s(row.iconSize ?? 22), height: s(row.iconSize ?? 22) }}
                />
                <Text style={[styles.rowLabel, { flex: 1, fontSize: s(15), lineHeight: s(20) }]}>{row.label}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
      <StateButtons
        scale={scale}
        primary={primary}
        secondary={secondary}
        paddingTop={s(CONTENT_GAP)}
        paddingBottom={pinnedBottom(scale, bottomInset)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  headerTitle: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  title: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  body: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: BODY,
    fontWeight: '400',
  },
  rowLabel: {
    fontFamily: sf.medium,
    color: palette.text,
    fontWeight: '400',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  secondaryLabel: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.86,
  },
});
