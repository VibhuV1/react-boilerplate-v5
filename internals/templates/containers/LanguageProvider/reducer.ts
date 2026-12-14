/*
 *
 * LanguageProvider reducer
 *
 */

import { produce } from 'immer';

import type { LanguageAction } from './actions';
import type { LanguageState } from './types';
import { CHANGE_LOCALE } from './constants';
import { DEFAULT_LOCALE } from '../../locales';

export const initialState: LanguageState = {
  locale: DEFAULT_LOCALE,
};

const languageProviderReducer = produce(
  (draft: LanguageState, action: LanguageAction) => {
    switch (action.type) {
      case CHANGE_LOCALE:
        draft.locale = action.locale;
        break;
    }
  },
  initialState,
);

export default languageProviderReducer;
