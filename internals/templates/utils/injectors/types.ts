import type { Reducer, Store } from 'redux';
import type { Saga, Task } from 'redux-saga';
import type {
  DAEMON,
  ONCE_TILL_UNMOUNT,
  RESTART_ON_REMOUNT,
} from './constants';

export type SagaMode =
  typeof DAEMON | typeof ONCE_TILL_UNMOUNT | typeof RESTART_ON_REMOUNT;

// Injected slices have unrelated state and action types
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyReducer = Reducer<any, any>;

export interface SagaDescriptor {
  saga: Saga;
  mode?: SagaMode;
}

export interface RunningSaga extends SagaDescriptor {
  task: Task;
}

/** The redux store with the registries the injectors need. */
export interface InjectedStore extends Store {
  runSaga: (saga: Saga, ...args: unknown[]) => Task;
  injectedReducers: Record<string, AnyReducer>;
  /** 'done' marks a saga that was stopped and may not start again. */
  injectedSagas: Record<string, RunningSaga | 'done'>;
}

export interface InjectReducerOptions {
  key: string;
  reducer: AnyReducer;
}

export interface InjectSagaOptions extends SagaDescriptor {
  key: string;
}
