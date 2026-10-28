export const sf = {
  light: 'SFProRounded-Light',
  regular: 'SFProRounded-Regular',
  medium: 'SFProRounded-Medium',
  semibold: 'SFProRounded-Semibold',
  bold: 'SFProRounded-Bold',
} as const;

export const sfProFonts = {
  [sf.light]: require('@/assets/fonts/SF-Pro-Rounded-Light.otf'),
  [sf.regular]: require('@/assets/fonts/SF-Pro-Rounded-Regular.otf'),
  [sf.medium]: require('@/assets/fonts/SF-Pro-Rounded-Medium.otf'),
  [sf.semibold]: require('@/assets/fonts/SF-Pro-Rounded-Semibold.otf'),
  [sf.bold]: require('@/assets/fonts/SF-Pro-Rounded-Bold.otf'),
};
