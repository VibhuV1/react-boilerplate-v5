import { createSelector } from 'reselect';
import type { RootState } from '../../types';
import { initialState } from './reducer';

/**
 * Direct selector to the language domain
 */

const selectLanguage = (state: RootState) => state.language || initialState;

/**
 * Select the language locale
 */

const makeSelectLocale = () =>
  createSelector(selectLanguage, languageState => languageState.locale);

export { selectLanguage, makeSelectLocale };
