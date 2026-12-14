/**
 * Create the store with dynamic reducers
 */

import { configureStore as createReduxStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { routerMiddleware } from 'utils/history';
import type { InjectedStore } from 'utils/injectors';
import createReducer from './reducers';
import type { RootState } from './types';

export default function configureStore(initialState: Partial<RootState> = {}) {
  const sagaMiddleware = createSagaMiddleware();

  // Create the store with two middlewares
  // 1. sagaMiddleware: Makes redux-sagas work
  // 2. routerMiddleware: Syncs the location/URL path to the state
  // Redux DevTools are enabled automatically outside production.
  const reduxStore = createReduxStore({
    reducer: createReducer(),
    // Reducers fill in whatever the initial state leaves out
    preloadedState: initialState as RootState,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        thunk: false,
        serializableCheck: false,
        immutableCheck: false,
      }).concat(sagaMiddleware, routerMiddleware),
    devTools: process.env.NODE_ENV !== 'production',
  });

  // Extensions used by utils/injectors
  const extensions: Pick<
    InjectedStore,
    'runSaga' | 'injectedReducers' | 'injectedSagas'
  > = {
    runSaga: sagaMiddleware.run,
    injectedReducers: {}, // Reducer registry
    injectedSagas: {}, // Saga registry
  };
  const store = Object.assign(reduxStore, extensions);

  // Make reducers hot reloadable, see http://mxs.is/googmo
  /* istanbul ignore next */
  if (module.hot) {
    module.hot.accept('./reducers', () => {
      store.replaceReducer(createReducer(store.injectedReducers));
    });
  }

  return store;
}
