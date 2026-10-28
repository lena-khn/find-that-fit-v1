export type LanguageCode =
  | 'en'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'it'
  | 'nl'
  | 'pl'
  | 'ru'
  | 'uk'
  | 'tr'
  | 'ar'
  | 'hi'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'id'
  | 'vi'
  | 'th'
  | 'sv';

export type LanguageOption = {
  code: LanguageCode;
  name: string;
  native: string;
};

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'es', name: 'Spanish', native: 'Español' },
  { code: 'fr', name: 'French', native: 'Français' },
  { code: 'de', name: 'German', native: 'Deutsch' },
  { code: 'pt', name: 'Portuguese', native: 'Português' },
  { code: 'it', name: 'Italian', native: 'Italiano' },
  { code: 'nl', name: 'Dutch', native: 'Nederlands' },
  { code: 'pl', name: 'Polish', native: 'Polski' },
  { code: 'ru', name: 'Russian', native: 'Русский' },
  { code: 'uk', name: 'Ukrainian', native: 'Українська' },
  { code: 'tr', name: 'Turkish', native: 'Türkçe' },
  { code: 'ar', name: 'Arabic', native: 'العربية' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'zh', name: 'Chinese', native: '中文' },
  { code: 'ja', name: 'Japanese', native: '日本語' },
  { code: 'ko', name: 'Korean', native: '한국어' },
  { code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia' },
  { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt' },
  { code: 'th', name: 'Thai', native: 'ไทย' },
  { code: 'sv', name: 'Swedish', native: 'Svenska' },
];

const BY_NAME = Object.fromEntries(LANGUAGES.map((language) => [language.name.toLowerCase(), language.code]));
const BY_CODE = Object.fromEntries(LANGUAGES.map((language) => [language.code, language]));

export function normalizeLanguage(value: string | undefined | null): LanguageCode {
  if (!value) return 'en';
  const trimmed = value.trim();
  if (trimmed in BY_CODE) return trimmed as LanguageCode;
  return BY_NAME[trimmed.toLowerCase()] ?? 'en';
}

export function languageOption(code: string) {
  return BY_CODE[normalizeLanguage(code)];
}
