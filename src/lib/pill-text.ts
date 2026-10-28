import { Platform, type TextStyle } from 'react-native';

export const androidPillText: TextStyle =
  Platform.OS === 'android' ? { includeFontPadding: false, textAlignVertical: 'center' } : {};
