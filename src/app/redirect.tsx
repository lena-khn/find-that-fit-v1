import { Image } from '@/components/sharp-image';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { ScreenGrid } from '@/components/screen-grid';
import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { androidPillText } from '@/lib/pill-text';
import { pinnedBottom } from '@/lib/screen-gap';
import { goBack } from '@/lib/navigation';
import { formatPrice, type MatchKind } from '@/lib/matches';
import { productDetail } from '@/lib/product-detail';

const HAIRLINE = '#EAEAEA';
const PHOTO = '#B4B4B4';
const KIND_COLOR: Record<MatchKind, string> = {
  exact: '#60B868',
  close: '#50B0D8',
  similar: '#9CC8FC',
  dupe: '#A870BC',
};
const SUBTLE = '#757574';
const FOOTER = '#A8A8A8';
const REDIRECT_DELAY = 1800;

const BACK = require('@/assets/images/redirect/back.png');
const SPINNER = require('@/assets/images/redirect/spinner.png');
const GLOW = require('@/assets/images/redirect/glow.png');
const BLANK_PAGE = 'about:blank';

const KIND_LABEL = {
  close: 'matches.closeMatch',
  similar: 'matches.similar',
  dupe: 'matches.dupe',
} as const;

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

export default function RedirectScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string; store?: string; name?: string; price?: string; kind?: string }>();
  const detail = productDetail(first(params.id) || undefined);
  const store = first(params.store) || detail.store;
  const offer = detail.offers.find((item) => item.store === store);
  const name = first(params.name) || detail.name;
  const priceValue = Number(first(params.price));
  const price = Number.isFinite(priceValue) && priceValue > 0 ? priceValue : (offer?.price ?? detail.price);
  const kind = (first(params.kind) || detail.kind) as MatchKind;
  const { frameWidth: column, scale, insets } = usePhoneFrame();
  const s = (value: number) => value * scale;

  const leave = () => {
    goBack({ pathname: '/product', params: { id: detail.id } });
  };

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      const destination = offer?.url && offer.url.startsWith('https://') ? offer.url : BLANK_PAGE;
      void WebBrowser.openBrowserAsync(destination)
        .catch(() => undefined)
        .finally(() => {
          if (alive) leave();
        });
    }, REDIRECT_DELAY);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [detail.id]);

  return (
    <View style={styles.screen}>
      <View style={{ width: column, flex: 1 }}>
        <ScreenGrid scale={scale} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          hitSlop={10}
          onPress={leave}
          style={{ position: 'absolute', top: Math.max(s(44), insets.top + s(8)), left: s(18), zIndex: 2, width: s(24), height: s(24), justifyContent: 'center' }}>
          <Image source={BACK} contentFit="contain" style={{ width: s(18), height: s(18) }} />
        </Pressable>

        <View style={[styles.middle, { paddingTop: s(36), paddingBottom: s(48) }]}>
          <Spinner size={s(50)} />
          <Text style={[styles.title, { fontSize: s(28), lineHeight: s(34), marginTop: s(30) }]}>{t('redirect.title', { store })}</Text>
          <Text style={[styles.subtitle, { fontSize: s(14), lineHeight: s(18), marginTop: s(12), width: s(248) }]}>
            {t('redirect.body', { store })}
          </Text>
          <ListingCard
            scale={scale}
            store={store}
            name={name}
            price={formatPrice(price)}
            kind={kind === 'exact' ? t('matches.exactMatch') : t(KIND_LABEL[kind])}
            color={KIND_COLOR[kind]}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.cancel')}
          onPress={leave}
          style={{
            marginHorizontal: s(41),
            height: s(48),
            borderRadius: s(24),
            backgroundColor: palette.white,
            borderWidth: 1,
            borderColor: '#E4E4E4',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={[styles.cancel, { fontSize: s(16), lineHeight: s(20) }]}>{t('common.cancel')}</Text>
        </Pressable>
        <Text
          style={[
            styles.footer,
            {
              fontSize: s(11),
              lineHeight: s(15),
              marginTop: s(18),
              marginHorizontal: s(36),
              marginBottom: pinnedBottom(scale, insets.bottom),
            },
          ]}>
          {t('redirect.footer')}
        </Text>
      </View>
    </View>
  );
}

function Spinner({ size }: { size: number }) {
  const { t } = useTranslation();
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withRepeat(withTiming(1, { duration: 1700, easing: Easing.linear }), -1, false);
  }, [turn]);
  const spin = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value * 360}deg` }],
  }));
  return (
    <Animated.View accessibilityLabel={t('common.loading')} style={[{ width: size, height: size }, spin]}>
      <Image source={SPINNER} contentFit="contain" style={{ width: size, height: size }} />
    </Animated.View>
  );
}

function ListingCard({
  scale,
  store,
  name,
  price,
  kind,
  color,
}: {
  scale: number;
  store: string;
  name: string;
  price: string;
  kind: string;
  color: string;
}) {
  const s = (value: number) => value * scale;
  return (
    <View style={{ width: s(290), height: s(86), marginTop: s(22), alignSelf: 'center' }}>
      <Image
        source={GLOW}
        contentFit="fill"
        pointerEvents="none"
        style={{ position: 'absolute', left: s(1.5), width: s(287), height: s(82), bottom: 0 }}
      />
      <View
        style={{
          height: s(80),
          borderRadius: s(12),
          borderWidth: 1,
          borderColor: HAIRLINE,
          backgroundColor: palette.white,
        }}>
        <View
          style={{
            position: 'absolute',
            left: s(6),
            top: s(8),
            width: s(58),
            height: s(64),
            borderRadius: s(8),
            backgroundColor: PHOTO,
          }}
        />
        <Text
          style={[styles.cardStore, { position: 'absolute', left: s(76), top: s(14), right: s(72), fontSize: s(12), lineHeight: s(15) }]}
          numberOfLines={1}>
          {store}
        </Text>
        <Text style={[styles.cardPrice, { position: 'absolute', right: s(14), top: s(13), fontSize: s(15), lineHeight: s(18) }]}>{price}</Text>
        <Text
          style={[styles.cardName, { position: 'absolute', left: s(76), top: s(32), width: s(122), fontSize: s(13), lineHeight: s(16) }]}
          numberOfLines={2}>
          {name}
        </Text>
        <View
          style={{
            position: 'absolute',
            right: s(10),
            top: s(40),
            height: s(18),
            paddingHorizontal: s(8),
            borderRadius: s(9),
            backgroundColor: color,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={[styles.pill, { fontSize: s(11) }, Platform.OS === 'android' ? androidPillText : { lineHeight: s(13) }]}>{kind}</Text>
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
  middle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  subtitle: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: SUBTLE,
  },
  cancel: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  footer: {
    textAlign: 'center',
    fontFamily: sf.regular,
    fontWeight: '400',
    color: FOOTER,
  },
  cardStore: {
    fontFamily: sf.regular,
    fontWeight: '400',
    color: '#777777',
  },
  cardPrice: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  cardName: {
    fontFamily: sf.semibold,
    fontWeight: '400',
    color: palette.text,
  },
  pill: {
    fontFamily: sf.medium,
    fontWeight: '400',
    color: palette.white,
  },
});
