/**
 * Test injectors
 */

import type { Mock } from 'vitest';
import type { ComponentType } from 'react';
import { Provider } from 'react-redux';
import { render } from '@testing-library/react';

import configureStore from '../../../configureStore';
import injectReducer, { useInjectReducer } from '../injectReducer';
import getInjectors from '../reducerInjectors';

vi.mock('../reducerInjectors', () => ({ default: vi.fn() }));

// Fixtures
const Component = (props: Record<string, string>) => (
  <span data-testid="props">{JSON.stringify(props)}</span>
);
const reducer = (s: unknown = null) => s;

describe('injectReducer decorator', () => {
  let store: ReturnType<typeof configureStore>;
  let injectors: { injectReducer: Mock };
  let ComponentWithReducer: ComponentType<Record<string, string>>;

  beforeEach(() => {
    store = configureStore({});
    injectors = {
      injectReducer: vi.fn(),
    };
    vi.mocked(getInjectors as Mock).mockImplementation(() => injectors);
    ComponentWithReducer = injectReducer({ key: 'test', reducer })(Component);
  });

  it('should inject a given reducer', () => {
    render(
      <Provider store={store}>
        <ComponentWithReducer />
      </Provider>,
    );

    expect(injectors.injectReducer).toHaveBeenCalledTimes(1);
    expect(injectors.injectReducer).toHaveBeenCalledWith('test', reducer);
  });

  it('should set a correct display name', () => {
    expect(ComponentWithReducer.displayName).toBe('withReducer(Component)');
    expect(
      injectReducer({ key: 'test', reducer })(() => null).displayName,
    ).toBe('withReducer(Component)');
  });

  it('should propagate props', () => {
    const props = { testProp: 'test' };
    const { getByTestId } = render(
      <Provider store={store}>
        <ComponentWithReducer {...props} />
      </Provider>,
    );

    expect(JSON.parse(getByTestId('props').textContent)).toEqual(props);
  });
});

describe('useInjectReducer hook', () => {
  let store: ReturnType<typeof configureStore>;
  let injectors: { injectReducer: Mock };
  let ComponentWithReducer: ComponentType<Record<string, string>>;

  beforeEach(() => {
    injectors = {
      injectReducer: vi.fn(),
    };
    vi.mocked(getInjectors as Mock).mockImplementation(() => injectors);
    store = configureStore({});
    ComponentWithReducer = () => {
      useInjectReducer({ key: 'test', reducer });
      return null;
    };
  });

  it('should inject a given reducer', () => {
    render(
      <Provider store={store}>
        <ComponentWithReducer />
      </Provider>,
    );

    expect(injectors.injectReducer).toHaveBeenCalledTimes(1);
    expect(injectors.injectReducer).toHaveBeenCalledWith('test', reducer);
  });
});
