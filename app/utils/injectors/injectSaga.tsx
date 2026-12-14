import { Component, useEffect, type ComponentType } from 'react';
import hoistNonReactStatics from 'hoist-non-react-statics';
import {
  ReactReduxContext,
  useStore,
  type ReactReduxContextValue,
} from 'react-redux';

import { DAEMON } from './constants';
import getInjectors from './sagaInjectors';
import type { InjectSagaOptions } from './types';

/**
 * Dynamically injects a saga, passes component's props as saga arguments
 *
 * By default (constants.DAEMON) the saga will be started
 * on component mount and never canceled or started again. Another two options:
 *   - constants.RESTART_ON_REMOUNT — the saga will be started on component mount and
 *   cancelled with `task.cancel()` on component unmount for improved performance,
 *   - constants.ONCE_TILL_UNMOUNT — behaves like 'RESTART_ON_REMOUNT' but never runs it again.
 *
 */
export default ({ key, saga, mode = DAEMON }: InjectSagaOptions) =>
  <Props extends object>(WrappedComponent: ComponentType<Props>) => {
    class InjectSaga extends Component<Props> {
      injectors: ReturnType<typeof getInjectors>;

      static WrappedComponent = WrappedComponent;

      static contextType = ReactReduxContext;

      static displayName = `withSaga(${
        WrappedComponent.displayName || WrappedComponent.name || 'Component'
      })`;

      constructor(props: Props, context: ReactReduxContextValue) {
        super(props);

        this.injectors = getInjectors(context.store);

        this.injectors.injectSaga(key, { saga, mode }, this.props);
      }

      componentWillUnmount() {
        this.injectors.ejectSaga(key);
      }

      render() {
        return <WrappedComponent {...this.props} />;
      }
    }

    return hoistNonReactStatics(InjectSaga, WrappedComponent);
  };

const useInjectSaga = ({ key, saga, mode = DAEMON }: InjectSagaOptions) => {
  const store = useStore();
  useEffect(() => {
    const injectors = getInjectors(store);
    injectors.injectSaga(key, { saga, mode });

    return () => {
      injectors.ejectSaga(key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

export { useInjectSaga };
