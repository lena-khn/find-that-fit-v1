import { Platform, type TextStyle } from 'react-native';

const androidFont: TextStyle = Platform.OS === 'android' ? { includeFontPadding: false } : {};

/** Single-line field text. A line box taller than the font draws the glyphs above center. */
export const centeredInput: TextStyle = {
  textAlignVertical: 'center',
  paddingTop: 0,
  paddingBottom: 0,
  ...androidFont,
};

/** Multiline field text. Keeps the first line at the top without Android's extra font padding. */
export const topInput: TextStyle = {
  textAlignVertical: 'top',
  ...androidFont,
};
