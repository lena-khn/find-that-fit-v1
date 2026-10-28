import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { normalizeLanguage, type LanguageCode } from '@/i18n/languages';
import ar from '@/i18n/locales/ar';
import de from '@/i18n/locales/de';
import en from '@/i18n/locales/en';
import es from '@/i18n/locales/es';
import fr from '@/i18n/locales/fr';
import hi from '@/i18n/locales/hi';
import id from '@/i18n/locales/id';
import it from '@/i18n/locales/it';
import ja from '@/i18n/locales/ja';
import ko from '@/i18n/locales/ko';
import nl from '@/i18n/locales/nl';
import pl from '@/i18n/locales/pl';
import pt from '@/i18n/locales/pt';
import ru from '@/i18n/locales/ru';
import sv from '@/i18n/locales/sv';
import th from '@/i18n/locales/th';
import tr from '@/i18n/locales/tr';
import uk from '@/i18n/locales/uk';
import vi from '@/i18n/locales/vi';
import zh from '@/i18n/locales/zh';

const catalogs = { en, es, fr, de, pt, it, nl, pl, ru, uk, tr, ar, hi, zh, ja, ko, id, vi, th, sv };

void i18n.use(initReactI18next).init({
  resources: Object.fromEntries(Object.entries(catalogs).map(([code, translation]) => [code, { translation }])),
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  compatibilityJSON: 'v4',
  returnNull: false,
});

export function applyLanguage(code: string): LanguageCode {
  const next = normalizeLanguage(code);
  if (i18n.resolvedLanguage !== next) void i18n.changeLanguage(next);
  return next;
}

export default i18n;
