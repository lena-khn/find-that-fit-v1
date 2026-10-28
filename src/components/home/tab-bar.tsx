import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { type RefObject } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';

const CREAM = '#F7F6F3';

export type HomeTab = 'home' | 'scan' | 'collections';

const TABS: { id: HomeTab; label: 'tabs.home' | 'tabs.scan' | 'tabs.collections'; href: '/home' | '/scan' | '/collections'; icon: number; width: number; height: number }[] = [
  { id: 'home', label: 'tabs.home', href: '/home', icon: require('@/assets/images/home/tab-home.png'), width: 30, height: 30 },
  { id: 'scan', label: 'tabs.scan', href: '/scan', icon: require('@/assets/images/home/tab-search.png'), width: 22, height: 22 },
  {
    id: 'collections',
    label: 'tabs.collections',
    href: '/collections',
    icon: require('@/assets/images/home/tab-saved.png'),
    width: 20,
    height: 24,
  },
];

export function HomeTabBar({
  scale,
  bottom,
  active,
  anchorRef,
}: {
  scale: number;
  bottom: number;
  active: HomeTab;
  anchorRef?: RefObject<View | null>;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;

  return (
    <View style={[styles.bar, { bottom, width: s(226), height: s(61), borderRadius: s(31) }]}>
      {TABS.map((tab) => (
        <TabHit
          key={tab.id}
          tab={tab}
          selected={tab.id === active}
          scale={s}
          anchorRef={tab.id === 'collections' ? anchorRef : undefined}
          label={t(tab.label)}
        />
      ))}
    </View>
  );
}

function TabHit({
  tab,
  selected,
  scale,
  anchorRef,
  label,
}: {
  tab: (typeof TABS)[number];
  selected: boolean;
  scale: (value: number) => number;
  anchorRef?: RefObject<View | null>;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      hitSlop={6}
      onPress={() => router.navigate(tab.href)}
      style={({ pressed }) => [styles.hit, pressed && styles.pressed]}>
      <View
        ref={anchorRef}
        collapsable={false}
        style={{
          width: scale(65),
          height: scale(50),
          borderRadius: scale(45),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? palette.white : 'transparent',
        }}>
        <Image
          source={tab.icon}
          contentFit="contain"
          accessible={false}
          tintColor={selected ? palette.text : CREAM}
          style={{ width: scale(tab.width), height: scale(tab.height) }}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.text,
  },
  hit: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
});
