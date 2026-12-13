import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';

export default defineConfig(({ mode }) => {
  // Create React App exposed REACT_APP_* variables through `process.env`.
  // Keep that working, so neither your code nor your .env files have to change.
  const env = loadEnv(mode, import.meta.dirname, 'REACT_APP_');

  return {
    base: '__BASE__',
    plugins: [
      react(),
      // import Icon from './icon.svg?react'
      svgr(),
    ],
    resolve: {
      // Imports such as `app/components/Button`, from `paths` in tsconfig.json
      tsconfigPaths: true,
    },
    define: {
      'process.env.PUBLIC_URL': JSON.stringify('__PUBLIC_URL__'),
      ...Object.fromEntries(
        Object.entries(env).map(([name, value]) => [
          `process.env.${name}`,
          JSON.stringify(value),
        ]),
      ),
    },
    envPrefix: ['VITE_', 'REACT_APP_'],
    server: { port: 3000 /* PROXY */ },
    preview: { port: 3000 },
    build: { outDir: 'build' },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/setupTests.ts'],
      include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}'],
      restoreMocks: true,
      coverage: __COVERAGE__,
    },
  };
});
