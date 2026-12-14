import invariant from 'invariant';

import checkStore from './checkStore';
import createReducer from '../../reducers';
import type { AnyReducer, InjectedStore } from './types';

export function injectReducerFactory(store: InjectedStore, isValid?: boolean) {
  return function injectReducer(key: string, reducer: AnyReducer) {
    if (!isValid) checkStore(store);

    invariant(
      typeof key === 'string' && key !== '' && typeof reducer === 'function',
      '(app/utils...) injectReducer: Expected `reducer` to be a reducer function',
    );

    // Check `store.injectedReducers[key] === reducer` for hot reloading when a key is the same but a reducer is different
    if (
      Reflect.has(store.injectedReducers, key) &&
      store.injectedReducers[key] === reducer
    )
      return;

    store.injectedReducers[key] = reducer;
    store.replaceReducer(createReducer(store.injectedReducers));
  };
}

export default function getInjectors(store: unknown) {
  checkStore(store);

  return {
    injectReducer: injectReducerFactory(store, true),
  };
}
