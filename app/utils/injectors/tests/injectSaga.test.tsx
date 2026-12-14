/**
 * Test injectors
 */

import type { Mock } from 'vitest';
import type { ComponentType } from 'react';
import { put } from 'redux-saga/effects';
import { Provider } from 'react-redux';
import { render } from '@testing-library/react';

import configureStore from '../../../configureStore';
import injectSaga, { useInjectSaga } from '../injectSaga';
import getInjectors from '../sagaInjectors';
import type { SagaMode } from '../types';

vi.mock('../sagaInjectors', () => ({ default: vi.fn() }));

// Fixtures
const Component = (props: Record<string, string>) => (
  <span data-testid="props">{JSON.stringify(props)}</span>
);

function* testSaga() {
  yield put({ type: 'TEST', payload: 'yup' });
}

describe('injectSaga decorator', () => {
  let store: ReturnType<typeof configureStore>;
  let injectors: { injectSaga: Mock; ejectSaga: Mock };
  let ComponentWithSaga: ComponentType<Record<string, string>>;

  beforeEach(() => {
    store = configureStore({});
    injectors = {
      injectSaga: vi.fn(),
      ejectSaga: vi.fn(),
    };
    vi.mocked(getInjectors as Mock).mockImplementation(() => injectors);
    ComponentWithSaga = injectSaga({
      key: 'test',
      saga: testSaga,
      mode: 'testMode' as SagaMode,
    })(Component);
  });

  it('should inject given saga, mode, and props', () => {
    const props = { test: 'test' };
    render(
      <Provider store={store}>
        <ComponentWithSaga {...props} />
      </Provider>,
    );

    expect(injectors.injectSaga).toHaveBeenCalledTimes(1);
    expect(injectors.injectSaga).toHaveBeenCalledWith(
      'test',
      { saga: testSaga, mode: 'testMode' },
      props,
    );
  });

  it('should eject on unmount with a correct saga key', () => {
    const props = { test: 'test' };
    const { unmount } = render(
      <Provider store={store}>
        <ComponentWithSaga {...props} />
      </Provider>,
    );
    unmount();

    expect(injectors.ejectSaga).toHaveBeenCalledTimes(1);
    expect(injectors.ejectSaga).toHaveBeenCalledWith('test');
  });

  it('should set a correct display name', () => {
    expect(ComponentWithSaga.displayName).toBe('withSaga(Component)');
    expect(
      injectSaga({ key: 'test', saga: testSaga })(() => null).displayName,
    ).toBe('withSaga(Component)');
  });

  it('should propagate props', () => {
    const props = { testProp: 'test' };
    const { getByTestId } = render(
      <Provider store={store}>
        <ComponentWithSaga {...props} />
      </Provider>,
    );

    expect(JSON.parse(getByTestId('props').textContent)).toEqual(props);
  });
});

describe('useInjectSaga hook', () => {
  let store: ReturnType<typeof configureStore>;
  let injectors: { injectSaga: Mock; ejectSaga: Mock };
  let ComponentWithSaga: ComponentType<Record<string, string>>;

  beforeEach(() => {
    store = configureStore({});
    injectors = {
      injectSaga: vi.fn(),
      ejectSaga: vi.fn(),
    };
    vi.mocked(getInjectors as Mock).mockImplementation(() => injectors);
    ComponentWithSaga = () => {
      useInjectSaga({
        key: 'test',
        saga: testSaga,
        mode: 'testMode' as SagaMode,
      });
      return null;
    };
  });

  it('should inject given saga and mode', () => {
    const props = { test: 'test' };
    render(
      <Provider store={store}>
        <ComponentWithSaga {...props} />
      </Provider>,
    );

    expect(injectors.injectSaga).toHaveBeenCalledTimes(1);
    expect(injectors.injectSaga).toHaveBeenCalledWith('test', {
      saga: testSaga,
      mode: 'testMode',
    });
  });

  it('should eject on unmount with a correct saga key', () => {
    const props = { test: 'test' };
    const { unmount } = render(
      <Provider store={store}>
        <ComponentWithSaga {...props} />
      </Provider>,
    );
    unmount();

    expect(injectors.ejectSaga).toHaveBeenCalledTimes(1);
    expect(injectors.ejectSaga).toHaveBeenCalledWith('test');
  });
});
