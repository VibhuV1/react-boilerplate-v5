/**
 * i18n.ts
 *
 * This will setup the i18n language files and locale data for your app.
 */

import { DEFAULT_LOCALE } from './locales';

import enTranslationMessages from './translations/en.json';
import deTranslationMessages from './translations/de.json';

type Messages = Record<string, string>;

export const formatTranslationMessages = (
  locale: string,
  messages: Messages,
): Messages => {
  const defaultFormattedMessages: Messages =
    locale !== DEFAULT_LOCALE
      ? formatTranslationMessages(DEFAULT_LOCALE, enTranslationMessages)
      : {};
  const flattenFormattedMessages = (
    formattedMessages: Messages,
    key: string,
  ) => {
    const formattedMessage =
      !messages[key] && locale !== DEFAULT_LOCALE
        ? defaultFormattedMessages[key]
        : messages[key];
    return Object.assign(formattedMessages, { [key]: formattedMessage });
  };
  return Object.keys(messages).reduce(flattenFormattedMessages, {});
};

export const translationMessages = {
  en: formatTranslationMessages('en', enTranslationMessages),
  de: formatTranslationMessages('de', deTranslationMessages),
};
