import { Image } from '@/components/sharp-image';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/colors';
import { sf } from '@/constants/fonts';

const CLOSE = require('@/assets/images/matches/dismiss.png');
const GEAR = require('@/assets/images/inbox/settings.png');

export function InboxHeader({
  title,
  scale,
  top,
  onClose,
  onSettings,
  actionLabel,
  onAction,
  actionColor = '#D4585E',
}: {
  title: string;
  scale: number;
  top: number;
  onClose: () => void;
  onSettings?: () => void;
  actionLabel?: string;
  onAction?: () => void;
  actionColor?: string;
}) {
  const { t } = useTranslation();
  const s = (value: number) => value * scale;
  return (
    <View
      style={{
        marginTop: top,
        marginBottom: s(20),
        height: s(34),
        justifyContent: 'center',
        backgroundColor: palette.background,
      }}>
      <Text
        style={{
          textAlign: 'center',
          fontFamily: sf.semibold,
          fontWeight: '400',
          fontSize: s(17),
          lineHeight: s(22),
          color: palette.text,
        }}>
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        hitSlop={10}
        onPress={onClose}
        style={{
          position: 'absolute',
          left: s(18),
          width: s(28),
          height: s(28),
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Image source={CLOSE} contentFit="contain" style={{ width: s(14), height: s(14) }} />
      </Pressable>
      {actionLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={8}
          onPress={onAction}
          style={{
            position: 'absolute',
            right: s(20),
            height: s(28),
            justifyContent: 'center',
          }}>
          <Text
            style={{
              fontFamily: sf.medium,
              fontWeight: '400',
              fontSize: s(15),
              lineHeight: s(18),
              color: actionColor,
            }}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('inbox.settings')}
          hitSlop={8}
          onPress={onSettings}
          style={{
            position: 'absolute',
            right: s(18),
            width: s(30),
            height: s(30),
            borderRadius: s(15),
            backgroundColor: palette.white,
            borderWidth: 1,
            borderColor: '#E6E6E6',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Image source={GEAR} contentFit="contain" style={{ width: s(16), height: s(16) }} />
        </Pressable>
      )}
    </View>
  );
}
