import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';

import { SettingsHeader } from './ui';

export type LegalBlock = {
  heading?: string;
  body: string;
};

export function LegalScreen({ title, intro, updated, blocks }: { title: string; intro: string; updated: string; blocks: LegalBlock[] }) {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <SettingsHeader title={title} scale={scale} top={Math.max(insets.top + s(8), s(36))} below={s(CONTENT_GAP)} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: s(24) }}>
          <Text style={[styles.body, { fontSize: s(14), lineHeight: s(20), marginTop: s(8), marginHorizontal: s(26) }]}>{intro}</Text>
          <Text style={[styles.updated, { fontSize: s(13), lineHeight: s(18), marginTop: s(16), marginHorizontal: s(26) }]}>{updated}</Text>
          {blocks.map((block) => (
            <View key={block.heading ?? block.body} style={{ marginTop: s(22), marginHorizontal: s(26) }}>
              {block.heading ? (
                <Text style={[styles.heading, { fontSize: s(15), lineHeight: s(20), marginBottom: s(8) }]}>{block.heading}</Text>
              ) : null}
              <Text style={[styles.body, { fontSize: s(14), lineHeight: s(20) }]}>{block.body}</Text>
            </View>
          ))}
        </ScrollView>
        <View style={{ paddingTop: s(16), paddingBottom: pinnedBottom(scale, insets.bottom), paddingHorizontal: s(40) }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('legal.contact')}
            onPress={() => router.push('/support')}
            style={({ pressed }) => [styles.button, { height: s(51), borderRadius: s(26) }, pressed && styles.pressed]}>
            <Text style={[styles.buttonLabel, { fontSize: s(16), lineHeight: s(20) }]}>{t('legal.contact')}</Text>
          </Pressable>
        </View>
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
  body: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#818181',
  },
  updated: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#818181',
  },
  heading: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  button: {
    backgroundColor: palette.text,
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
