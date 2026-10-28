import { Image } from '@/components/sharp-image';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StateBack, StateButtons } from '@/components/state-screen';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { pinnedTop } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';

const SAVED = require('@/assets/images/states/saved.png');

export function EmptySaved({ scale, topInset, bottomPad }: { scale: number; topInset: number; bottomPad: number }) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;

  return (
    <View style={{ flex: 1 }}>
      <StateBack scale={scale} top={pinnedTop(scale, topInset)} onPress={() => goBack('/home')} />
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: bottomPad }}>
        <Image
          source={SAVED}
          contentFit="contain"
          accessible={false}
          style={{ width: s(104), height: s(75), alignSelf: 'center' }}
        />
        <Text
          style={{
            textAlign: 'center',
            fontFamily: sf.semibold,
            fontWeight: '400',
            color: palette.text,
            fontSize: s(26),
            lineHeight: s(32),
            marginTop: s(22),
            marginHorizontal: s(28),
          }}>
          {t('states.savedTitle')}
        </Text>
        <Text
          style={{
            textAlign: 'center',
            fontFamily: sf.regular,
            fontWeight: '400',
            color: '#8A8A8A',
            fontSize: s(14),
            lineHeight: s(20),
            marginTop: s(10),
            marginHorizontal: s(36),
          }}>
          {t('states.savedBody')}
        </Text>
        <StateButtons
          scale={scale}
          paddingTop={s(28)}
          paddingBottom={0}
          primary={{ label: t('states.searchOutfit'), onPress: () => router.push('/scan') }}
          secondary={{ label: t('states.createCollection'), onPress: () => router.push('/collection-new') }}
        />
      </ScrollView>
    </View>
  );
}
