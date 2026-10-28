import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from '@/components/sharp-image';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { HAIRLINE, SettingsHeader } from '@/components/settings/ui';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { CONTENT_GAP, pinnedBottom } from '@/lib/screen-gap';

const CHEVRON = require('@/assets/images/home/chevron.png');

const FAQ_IDS = [
  { id: 'close', question: 'help.q1', answer: 'help.a1' },
  { id: 'shots', question: 'help.q2', answer: 'help.a2' },
  { id: 'prices', question: 'help.q3', answer: 'help.a3' },
  { id: 'photos', question: 'help.q4', answer: 'help.a4' },
  { id: 'pro', question: 'help.q5', answer: 'help.a5' },
  { id: 'devices', question: 'help.q6', answer: 'help.a6' },
] as const;

export default function HelpScreen() {
  const { t } = useTranslation();
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;
  const [open, setOpen] = useState<string[]>(['close']);

  const toggle = (id: string) => {
    setOpen((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <SettingsHeader title={t('help.title')} scale={scale} top={Math.max(insets.top + s(8), s(36))} below={s(CONTENT_GAP)} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: pinnedBottom(scale, insets.bottom, 24) }}>
          <Text style={[styles.section, { fontSize: s(16), lineHeight: s(20), marginTop: s(8), marginLeft: s(26), marginBottom: s(12) }]}>
            {t('help.about')}
          </Text>
          <View
            style={{
              marginHorizontal: s(22),
              borderRadius: s(16),
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: HAIRLINE,
              overflow: 'hidden',
            }}>
            {FAQ_IDS.map((item, index) => {
              const question = t(item.question);
              const answer = t(item.answer);
              const expanded = open.includes(item.id);
              return (
                <View key={item.id} style={{ borderTopWidth: index === 0 ? 0 : 1, borderTopColor: HAIRLINE }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    accessibilityLabel={question}
                    onPress={() => toggle(item.id)}
                    style={{
                      minHeight: s(52),
                      paddingHorizontal: s(16),
                      paddingVertical: s(14),
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}>
                    <Text style={[styles.question, { flex: 1, fontSize: s(14), lineHeight: s(19), marginRight: s(12) }]}>{question}</Text>
                    <Image
                      source={CHEVRON}
                      contentFit="contain"
                      tintColor={palette.text}
                      style={{ width: s(12), height: s(12), transform: [{ rotate: expanded ? '-90deg' : '90deg' }] }}
                    />
                  </Pressable>
                  {expanded ? (
                    <Text style={[styles.answer, { fontSize: s(13), lineHeight: s(18), marginHorizontal: s(16), marginBottom: s(14) }]}>
                      {answer}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>

          <View
            style={{
              marginTop: s(22),
              marginHorizontal: s(22),
              borderRadius: s(22),
              backgroundColor: '#2A2A2A',
              paddingHorizontal: s(16),
              paddingTop: s(18),
              paddingBottom: s(16),
            }}>
            <Text style={[styles.stuck, { fontSize: s(18), lineHeight: s(23) }]}>{t('help.stuck')}</Text>
            <Text style={[styles.stuckBody, { fontSize: s(13), lineHeight: s(18), marginTop: s(8) }]}>
              {t('help.stuckBody')}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('help.contact')}
              onPress={() => router.push('/support')}
              style={({ pressed }) => [
                styles.contact,
                { height: s(48), borderRadius: s(24), marginTop: s(16) },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.contactLabel, { fontSize: s(16), lineHeight: s(20) }]}>{t('help.contact')}</Text>
            </Pressable>
          </View>
        </ScrollView>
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
  section: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  question: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.text,
  },
  answer: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#8A8A8A',
  },
  stuck: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.white,
  },
  stuckBody: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#D5D5D5',
  },
  contact: {
    backgroundColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactLabel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  pressed: {
    opacity: 0.86,
  },
});
