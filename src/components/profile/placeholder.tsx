import { Image } from '@/components/sharp-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack } from '@/lib/navigation';

const BACK = require('@/assets/images/product/back.png');

export function PlaceholderScreen({ title, body }: { title: string; body: string }) {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <View style={{ marginTop: Math.max(insets.top + s(8), s(36)), height: s(34), justifyContent: 'center' }}>
          <Text style={[styles.title, { fontSize: s(17), lineHeight: s(22) }]}>{title}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={10}
            onPress={() => goBack('/profile')}
            style={{ position: 'absolute', left: s(16), width: s(28), height: s(28), justifyContent: 'center' }}>
            <Image source={BACK} contentFit="contain" style={{ width: s(22), height: s(22) }} />
          </Pressable>
        </View>
        <Text style={[styles.body, { fontSize: s(15), lineHeight: s(22), marginTop: s(28), marginHorizontal: s(28) }]}>
          {body}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  title: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  body: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: palette.textSubtle,
  },
});
