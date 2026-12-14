/*
 *
 * LanguageProvider actions
 *
 */

import { CHANGE_LOCALE } from './constants';

export function changeLocale(languageLocale: string) {
  return {
    type: CHANGE_LOCALE,
    locale: languageLocale,
  } as const;
}

export type LanguageAction = ReturnType<typeof changeLocale>;
