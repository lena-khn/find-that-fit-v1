import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';

export function SaveToast({
  message,
  top,
  scale,
  onView,
  onDismiss,
}: {
  message: string;
  top: number;
  scale: number;
  onView?: () => void;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  useEffect(() => {
    const timer = setTimeout(() => dismiss.current(), 2800);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <View pointerEvents="box-none" style={[styles.host, { top, left: s(22.5), right: s(22.5) }]}>
      <View
        style={[
          styles.bar,
          {
            height: s(55),
            borderRadius: s(15),
            paddingLeft: s(19),
            paddingRight: onView ? s(28) : s(19),
          },
        ]}>
        <View style={[styles.check, { width: s(18), height: s(18), borderRadius: s(9) }]}>
          <View
            style={{
              width: s(7),
              height: s(4),
              borderLeftWidth: 1.5,
              borderBottomWidth: 1.5,
              borderColor: palette.white,
              transform: [{ rotate: '-45deg' }, { translateY: -s(1) }],
            }}
          />
        </View>
        <Text style={[styles.label, { fontSize: s(15), lineHeight: s(20), marginLeft: s(10) }]} numberOfLines={1}>
          {message}
        </Text>
        {onView ? (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onView} style={styles.viewHit}>
            <Text style={[styles.view, { fontSize: s(15), lineHeight: s(20) }]}>{t('common.view')}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    zIndex: 30,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
  },
  check: {
    backgroundColor: '#60BA6A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.white,
  },
  viewHit: {
    justifyContent: 'center',
  },
  view: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#BDBDBD',
  },
});
