import type { RouterState } from 'redux-first-history';
import type { AppState } from 'containers/App/types';
import type { LanguageState } from 'containers/LanguageProvider/types';

/**
 * The shape of the redux state. Containers that inject their own reducer add
 * their state to this interface from their `types.ts`, see
 * `containers/HomePage/types.ts`.
 */
export interface RootState {
  global: AppState;
  language: LanguageState;
  router: RouterState;
}
