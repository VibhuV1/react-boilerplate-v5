import type { RouterState } from 'redux-first-history';
import type { LanguageState } from 'containers/LanguageProvider/types';

/**
 * The shape of the redux state. Containers that inject their own reducer add
 * their state to this interface from their `types.ts`.
 */
export interface RootState {
  language: LanguageState;
  router: RouterState;
}
