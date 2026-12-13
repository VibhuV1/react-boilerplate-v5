/**
 * Dynamic reducer / saga injection.
 *
 * A typed, dependency-free replacement for the `redux-injectors` package, which
 * does not support React 19 or react-redux 9. The API is the same:
 *
 *   hooks  useInjectReducer({ key, reducer })   useInjectSaga({ key, saga, mode })
 *   HOCs   injectReducer({ key, reducer })(C)   injectSaga({ key, saga, mode })(C)
 *   store  createInjectorsEnhancer({ createReducer, runSaga })
 */

import { useEffect, useRef, useState, type ComponentType } from 'react';
import { useStore } from 'react-redux';
import type { Reducer, Store, StoreEnhancer } from 'redux';
import type { Saga, Task } from 'redux-saga';

export enum SagaInjectionModes {
  /** Started on mount, cancelled on unmount, started again on the next mount. */
  RESTART_ON_REMOUNT = '@@saga-injector/restart-on-remount',
  /** Started on the first mount and never cancelled. The default. */
  DAEMON = '@@saga-injector/daemon',
  /** Started on the first mount, cancelled on unmount, never started again. */
  ONCE_TILL_UNMOUNT = '@@saga-injector/once-till-unmount',
}

// `any` is deliberate: injected slices have unrelated state and action types
type AnyReducer = Reducer<any, any>;
type InjectedReducers = Record<string, AnyReducer>;
type RunSaga = (saga: Saga, ...args: any[]) => Task;

interface SagaDescriptor {
  saga: Saga;
  mode: SagaInjectionModes;
  task: Task;
}

export interface InjectorsOptions {
  createReducer: (injectedReducers: any) => AnyReducer;
  runSaga: RunSaga;
}

export interface InjectedStore extends Store {
  createReducer: InjectorsOptions['createReducer'];
  runSaga: RunSaga;
  injectedReducers: InjectedReducers;
  injectedSagas: Record<string, SagaDescriptor | 'done'>;
}

export interface InjectReducerOptions {
  key: string;
  reducer: AnyReducer;
}

export interface InjectSagaOptions {
  key: string;
  saga: Saga;
  mode?: SagaInjectionModes;
}

/** Prepares the store for the injectors below. */
export function createInjectorsEnhancer(
  options: InjectorsOptions,
): StoreEnhancer {
  return createStore =>
    ((reducer: AnyReducer, preloadedState?: any) =>
      Object.assign(createStore(reducer, preloadedState), {
        createReducer: options.createReducer,
        runSaga: options.runSaga,
        injectedReducers: {},
        injectedSagas: {},
      })) as any;
}

function toInjectedStore(store: Store): InjectedStore {
  const candidate = store as InjectedStore;
  if (!candidate.injectedReducers || !candidate.injectedSagas) {
    throw new Error(
      'The redux store is missing `createInjectorsEnhancer` (see utils/injectors)',
    );
  }
  return candidate;
}

/** Rebuilds the root reducer from the injected ones, for hot reloading. */
export function forceReducerReload(store: Store) {
  const s = toInjectedStore(store);
  s.replaceReducer(s.createReducer(s.injectedReducers));
}

function addReducer(
  store: InjectedStore,
  { key, reducer }: InjectReducerOptions,
) {
  // A different reducer under the same key means it was hot reloaded
  if (store.injectedReducers[key] === reducer) return;
  store.injectedReducers[key] = reducer;
  forceReducerReload(store);
}

const run = (
  store: InjectedStore,
  { key, saga, mode = SagaInjectionModes.DAEMON }: InjectSagaOptions,
) => {
  store.injectedSagas[key] = { saga, mode, task: store.runSaga(saga) };
};

function startSaga(store: InjectedStore, options: InjectSagaOptions) {
  const current = store.injectedSagas[options.key];
  if (!current) {
    run(store, options);
    return;
  }
  if (current !== 'done') {
    // A different saga under the same key means it was hot reloaded
    const reloaded =
      process.env.NODE_ENV !== 'production' && current.saga !== options.saga;
    if (reloaded) current.task.cancel();
    if (reloaded) run(store, options);
    // Never start a second copy next to a running one: StrictMode renders twice
    if (reloaded || current.task.isRunning()) return;
  }
  if (options.mode === SagaInjectionModes.RESTART_ON_REMOUNT) {
    run(store, options);
  }
}

function stopSaga(store: InjectedStore, key: string) {
  const current = store.injectedSagas[key];
  if (!current || current === 'done') return;
  if (current.mode === SagaInjectionModes.DAEMON) return;
  current.task.cancel();
  // Keep a marker so that ONCE_TILL_UNMOUNT sagas are not started again. In
  // development the descriptor stays, hot reloading compares its saga.
  if (process.env.NODE_ENV === 'production') store.injectedSagas[key] = 'done';
}

/** Injects a reducer before the component renders for the first time. */
export function useInjectReducer(options: InjectReducerOptions) {
  const store = toInjectedStore(useStore());
  // A state initialiser runs once, before the first render completes, so
  // selectors in the same component already see the injected state
  useState(() => addReducer(store, options));
}

/** Starts a saga when the component is created and stops it per `mode`. */
export function useInjectSaga(options: InjectSagaOptions) {
  const store = toInjectedStore(useStore());
  // Started before any effect runs: an effect that dispatches on mount must
  // find the saga already listening
  useState(() => startSaga(store, options));
  const initial = useRef(options);
  const mountedBefore = useRef(false);
  useEffect(() => {
    const { key, mode = SagaInjectionModes.DAEMON } = initial.current;
    // In development StrictMode unmounts and remounts the same instance once,
    // which has just cancelled the saga below
    if (mountedBefore.current && mode !== SagaInjectionModes.DAEMON) {
      run(store, initial.current);
    }
    mountedBefore.current = true;
    return () => stopSaga(store, key);
  }, [store]);
}

const nameOf = (Component: ComponentType<any>) =>
  Component.displayName || Component.name || 'Component';

export const injectReducer =
  (options: InjectReducerOptions) =>
  <P extends object>(Component: ComponentType<P>) => {
    const ReducerInjector = (props: P) => {
      useInjectReducer(options);
      return <Component {...props} />;
    };
    ReducerInjector.displayName = `withReducer(${nameOf(Component)})`;
    return ReducerInjector;
  };

export const injectSaga =
  (options: InjectSagaOptions) =>
  <P extends object>(Component: ComponentType<P>) => {
    const SagaInjector = (props: P) => {
      useInjectSaga(options);
      return <Component {...props} />;
    };
    SagaInjector.displayName = `withSaga(${nameOf(Component)})`;
    return SagaInjector;
  };
