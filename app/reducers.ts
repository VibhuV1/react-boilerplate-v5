/**
 * Combine all reducers in this file and export the combined reducers.
 */

import { combineReducers, type Reducer } from 'redux';

import { routerReducer } from 'utils/history';
import globalReducer from 'containers/App/reducer';
import languageProviderReducer from 'containers/LanguageProvider/reducer';
import type { AnyReducer } from 'utils/injectors/types';
import type { RootState } from './types';

/**
 * Merges the main reducer with the router state and dynamically injected reducers
 */
export default function createReducer(
  injectedReducers: Record<string, AnyReducer> = {},
) {
  const rootReducer = combineReducers({
    global: globalReducer,
    language: languageProviderReducer,
    router: routerReducer,
    ...injectedReducers,
  });

  return rootReducer as unknown as Reducer<RootState>;
}
