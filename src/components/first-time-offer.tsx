import { Image } from '@/components/sharp-image';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { pinnedBottom, pinnedTop } from '@/lib/screen-gap';

const CARD_STROKE = '#EBEBEB';
const BADGE_BG = '#E8E8E8';
const BADGE_TEXT = '#D4585E';
const PRICE_WAS = '#A8A8A8';
const PRICE_OFF = '#7A9E7E';
const BUTTON = '#2A2A2A';

export function FirstTimeOffer({
  onDismiss,
  onClaim,
}: {
  onDismiss: () => void;
  onClaim: () => void;
}) {
  const { t } = useTranslation();
  const { scale, insets } = usePhoneFrame();

  return (
      <View
        style={[
          styles.overlay,
          {
            paddingTop: pinnedTop(scale, insets.top, 16),
            paddingBottom: pinnedBottom(scale, insets.bottom),
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}>
        <ScrollView
          bounces={false}
          contentContainerStyle={styles.overlayContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.overlayScroll}>
        <View
          style={[
            styles.card,
            {
              width: 340 * scale,
              maxWidth: '100%',
              borderRadius: 28 * scale,
              paddingBottom: 16 * scale,
            },
          ]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            hitSlop={10}
            onPress={onDismiss}
            style={{
              position: 'absolute',
              top: 14 * scale,
              right: 18 * scale,
              width: 20 * scale,
              height: 23 * scale,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Image
              source={require('@/assets/images/offer/close.png')}
              contentFit="contain"
              accessible={false}
              style={{ width: 18 * scale, height: 21 * scale }}
            />
          </Pressable>

          <View
            style={[
              styles.badge,
              {
                marginTop: 49 * scale,
                width: 200 * scale,
                height: 33 * scale,
                borderRadius: 8 * scale,
              },
            ]}>
            <Text style={[styles.badgeText, { fontSize: 15 * scale, lineHeight: 20 * scale }]}>
              {t('offer.badge')}
            </Text>
          </View>

          <Text
            style={[
              styles.headline,
              {
                marginTop: 36 * scale,
                fontSize: 30 * scale,
                lineHeight: 36 * scale,
              },
            ]}>
            <Text style={styles.headlineLead}>{t('offer.lead')}{'\n'}</Text>
            <Text style={styles.headlineStrong}>{t('offer.strong')}</Text>
          </Text>

          <Text
            style={[
              styles.subtext,
              {
                marginTop: 12 * scale,
                fontSize: 13 * scale,
                lineHeight: 18 * scale,
              },
            ]}>
            {t('offer.body')}
          </Text>

          <Image
            source={require('@/assets/images/offer/ticket.png')}
            contentFit="contain"
            accessibilityLabel={t('offer.discount')}
              style={{
                marginTop: 25 * scale,
                width: 201 * scale,
                height: 152 * scale,
              }}
            />

          <View style={[styles.priceRow, { marginTop: 32 * scale, gap: 8 * scale }]}>
            <Text style={[styles.priceNow, { fontSize: 15 * scale, lineHeight: 20 * scale }]}>$10</Text>
            <Text style={[styles.priceWas, { fontSize: 15 * scale, lineHeight: 20 * scale }]}>$29.97</Text>
            <Text style={[styles.priceOff, { fontSize: 15 * scale, lineHeight: 20 * scale }]}>{t('offer.percent')}</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={onClaim}
            style={({ pressed }) => [
              styles.claim,
              {
                marginTop: 8 * scale,
                width: 288 * scale,
                height: 51 * scale,
                borderRadius: 26 * scale,
              },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.claimLabel, { fontSize: 16 * scale }]}>{t('offer.claim')}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={onDismiss}
            style={{ marginTop: 10 * scale }}>
            <Text style={[styles.decline, { fontSize: 16 * scale, lineHeight: 22 * scale }]}>{t('offer.decline')}</Text>
          </Pressable>
        </View>
        </ScrollView>
      </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.32)',
  },
  overlayScroll: {
    flex: 1,
    width: '100%',
  },
  overlayContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: CARD_STROKE,
    alignItems: 'center',
    ...Platform.select({
      web: { boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.12)' },
      default: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 24,
        elevation: 8,
      },
    }),
  },
  badge: {
    backgroundColor: BADGE_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: sf.semibold,
    color: BADGE_TEXT,
    fontWeight: '400',
  },
  headline: {
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  headlineLead: {
    fontFamily: sf.medium,
    color: palette.textMuted,
    fontWeight: '400',
  },
  headlineStrong: {
    fontFamily: sf.semibold,
    color: palette.text,
    fontWeight: '400',
  },
  subtext: {
    textAlign: 'center',
    fontFamily: sf.regular,
    color: palette.textSubtle,
    fontWeight: '400',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceNow: {
    fontFamily: sf.medium,
    color: palette.text,
    fontWeight: '400',
  },
  priceWas: {
    fontFamily: sf.medium,
    color: PRICE_WAS,
    fontWeight: '400',
    textDecorationLine: 'line-through',
  },
  priceOff: {
    fontFamily: sf.medium,
    color: PRICE_OFF,
    fontWeight: '400',
  },
  claim: {
    backgroundColor: BUTTON,
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimLabel: {
    fontFamily: sf.semibold,
    color: palette.white,
    fontWeight: '400',
  },
  decline: {
    fontFamily: sf.medium,
    color: palette.text,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
});
