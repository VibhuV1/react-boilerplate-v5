import type { ReactElement, ReactNode } from 'react';
import { render } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureAppStore } from 'store/configureStore';
import { ThemeProvider } from 'styles/theme/ThemeProvider';

interface Options {
  /** Pass false for components that render their own router, such as <App /> */
  router?: boolean;
}

/**
 * Renders a component inside everything the app provides at runtime: the
 * store, theme, router and document head. Replaces the shallow renderer, which
 * React 19 removed.
 */
export function renderWithProviders(
  ui: ReactElement,
  { router = true }: Options = {},
) {
  const store = configureAppStore();
  const Providers = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>
      <ThemeProvider>
        <HelmetProvider>
          {router ? <MemoryRouter>{children}</MemoryRouter> : <>{children}</>}
        </HelmetProvider>
      </ThemeProvider>
    </Provider>
  );
  return { store, ...render(ui, { wrapper: Providers }) };
}
