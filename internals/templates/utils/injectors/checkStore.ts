import invariant from 'invariant';
import type { InjectedStore } from './types';

const isFunction = (value: unknown) => typeof value === 'function';
const isObject = (value: unknown) =>
  value !== null && typeof value === 'object';

/**
 * Validate the shape of redux store
 */
export default function checkStore(
  store: unknown,
): asserts store is InjectedStore {
  const shape: Record<string, (value: unknown) => boolean> = {
    dispatch: isFunction,
    subscribe: isFunction,
    getState: isFunction,
    replaceReducer: isFunction,
    runSaga: isFunction,
    injectedReducers: isObject,
    injectedSagas: isObject,
  };
  invariant(
    isObject(store) &&
      Object.keys(shape).every(key =>
        shape[key]((store as Record<string, unknown>)[key]),
      ),
    '(app/utils...) injectors: Expected a valid redux store',
  );
}
