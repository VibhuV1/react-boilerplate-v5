import { Component, useEffect, type ComponentType } from 'react';
import hoistNonReactStatics from 'hoist-non-react-statics';
import {
  ReactReduxContext,
  useStore,
  type ReactReduxContextValue,
} from 'react-redux';

import getInjectors from './reducerInjectors';
import type { InjectReducerOptions } from './types';

/**
 * Dynamically injects a reducer
 */
export default ({ key, reducer }: InjectReducerOptions) =>
  <Props extends object>(WrappedComponent: ComponentType<Props>) => {
    class ReducerInjector extends Component<Props> {
      static WrappedComponent = WrappedComponent;

      static contextType = ReactReduxContext;

      static displayName = `withReducer(${
        WrappedComponent.displayName || WrappedComponent.name || 'Component'
      })`;

      constructor(props: Props, context: ReactReduxContextValue) {
        super(props);

        getInjectors(context.store).injectReducer(key, reducer);
      }

      render() {
        return <WrappedComponent {...this.props} />;
      }
    }

    return hoistNonReactStatics(ReducerInjector, WrappedComponent);
  };

const useInjectReducer = ({ key, reducer }: InjectReducerOptions) => {
  const store = useStore();
  useEffect(() => {
    getInjectors(store).injectReducer(key, reducer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

export { useInjectReducer };
