# Migrating an existing app to react-boilerplate v5

v5 brings every dependency of the boilerplate to its current major (React 19,
react-router 7, Redux Toolkit 2 / redux 5, react-intl 12, styled-components 6,
immer 11, webpack 5, Babel 8, Vitest 5, ESLint 10 flat config, Prettier 3,
stylelint 18, Express 5) on the current Node LTS. This guide, together with the
script in `internals/migration/migrate-to-v5.mjs`, upgrades an app that was
generated from **any** earlier flavour of the boilerplate:

| Flavour                  | How to recognise it                                                                                       |
| ------------------------ | --------------------------------------------------------------------------------------------------------- |
| **v3.x**                 | `app/utils/injectReducer.js` exports a HOC only; containers use `compose(withReducer, withSaga, connect)` |
| **v4.0.0** (`master`)    | `app/utils/injectReducer.js` also exports `useInjectReducer`                                              |
| **dev** (unreleased 4.1) | `redux-injectors` in `package.json`, `react-helmet-async`, `react-hot-loader`                             |

All three converge on the same v5 target, so the same script handles them. How much is left
for you afterwards differs:

- **v4.0.0 and dev**: the stock example app migrates with no manual steps; your own code needs
  only the items the script prints as WARN.
- **v3.x**: the toolchain, dependencies and entry files are migrated and the project installs
  cleanly, but two things from that era cannot be converted mechanically and are listed per file:
  tests written with **enzyme** (no adapter exists for React 17+, rewrite with Testing Library) and
  **immutable.js** state (`fromJS`, `state.get(...)`, `redux-immutable`), which v5 replaces with
  plain objects and immer.

Apps made with **react-boilerplate-cra-template** (Create React App) are supported too, through
their own path: see [Create React App template](#create-react-app-template).

## Requirements

- Node **24.15 or newer** (current LTS) and npm **11**. `nvm install 24 && nvm use 24`.
- A clean git working tree in the target app (the script refuses to run on a dirty tree; it also
  writes a full backup to `.v5-migration-backup/`).

## Running the script

In your app's folder, on Node 24.15 or newer:

```bash
npx react-boilerplate-upgrade --dry-run  # report only, change nothing
npx react-boilerplate-upgrade            # upgrade this folder
```

Or run it from a checkout of this repository, for example to try a change to the script itself:

```bash
git clone --depth=1 https://github.com/VibhuV1/react-boilerplate-v5.git
cd react-boilerplate-v5 && npm install
node internals/migration/migrate-to-v5.mjs /absolute/path/to/your-app
```

What it does, in order:

1. **Preflight**: verifies `package.json` + `app/` exist, the git tree is clean, and detects the flavour.
2. **Backup**: copies everything it will overwrite or delete to `<app>/.v5-migration-backup/`.
3. **Toolchain copy** from the boilerplate: `internals/{webpack,testing,scripts,generators,mocks}`,
   `server/`, `babel.config.js`, `vitest.config.mjs`, `eslint.config.js`, `.stylelintrc.json`,
   `.prettierrc`, `.prettierignore`, `.nvmrc`, `.npmrc`, `.editorconfig`, `.husky/`,
   `.github/workflows/ci.yml`, `app/utils/injectors/`, `app/utils/history.js`,
   `app/utils/loadable.js`, `app/configureStore.js`, `app/manifest.json`.
   Deletes the superseded files: `.eslintrc*`, `.stylelintrc`, `.babelrc`, `.travis.yml`,
   `appveyor.yml`, the old `app/utils/{injectReducer,injectSaga,reducerInjectors,sagaInjectors,checkStore,constants}.js`.
4. **package.json**: sets `engines`, `browserslist`, `scripts`, `lint-staged`; removes `husky`,
   `pre-commit`, `resolutions`; pins every boilerplate dependency to the v5 version; removes the
   packages v5 dropped. Then **your own dependencies** go through the modernizer described in the
   next section (successor packages, newest compatible version, re-added Sass/Less rules).
5. **Codemods** over `app/**/*.{js,jsx}` (idempotent; each prints how many files it touched) —
   see the table below. Anything it cannot rewrite safely is printed as a **WARN** with `file:line`.
6. `npm install`. If npm reports a peer conflict (ERESOLVE) the script backs off only the package npm
   names to the newest version that fits, and retries (up to three times, never `--legacy-peer-deps`).
   Then `prettier --write` and `eslint --fix` over `app/`, and any codemod a replaced package ships
   (for example MUI's `v5.0.0/preset-safe`).

Then run the verification commands at the end of this page and work through the WARN list.

## Breaking changes and how they are handled

| Area               | Before (v3/v4/dev)                                                                                    | After (v5)                                                                                                                                                        | Script                                                                                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node               | 8 – 14                                                                                                | ≥ 24                                                                                                                                                              | `engines`, `.nvmrc`                                                                                                                                 |
| JSX                | `import React from 'react'` everywhere                                                                | automatic runtime; `React` import only when `React.x` is used                                                                                                     | removes unused `React` imports                                                                                                                      |
| Render             | `ReactDOM.render(<App/>, MOUNT_NODE)`                                                                 | `createRoot(MOUNT_NODE).render(<App/>)`                                                                                                                           | codemod in `app/app.js`                                                                                                                             |
| Polyfills          | `react-app-polyfill`, `@babel/polyfill`, `intl` + `window.Intl` branch                                | none (browserslist `defaults`)                                                                                                                                    | removes imports and the `Intl` branch                                                                                                               |
| Router sync        | `connected-react-router` (`ConnectedRouter`, `connectRouter`, `routerMiddleware(history)`)            | `redux-first-history` (`HistoryRouter` from `redux-first-history/rr6`, `routerReducer`, `routerMiddleware` from `utils/history`)                                  | codemod in `app.js`, `reducers.js`; `push/replace/go*` imports are renamed                                                                          |
| react-router       | v5: `Switch`, `Route exact component={X}`, `Redirect`, `withRouter`, `useHistory`                     | v7: `Routes`, `Route element={<X/>}`, `Navigate`, hooks (`useNavigate`, `useParams`, `useLocation`)                                                               | `Switch`/`Route`/`Redirect` rewritten; `withRouter`, `useHistory`, `useRouteMatch` → WARN                                                           |
| Store              | `createStore` + `compose` + devtools compose                                                          | `@reduxjs/toolkit` `configureStore` with saga + router middleware; `store.runSaga`, `store.injectedReducers`, `store.injectedSagas` kept                          | `configureStore.js` replaced (custom middleware must be re-added; the old file is in the backup)                                                    |
| Injectors          | `utils/injectReducer`, `utils/injectSaga`, `utils/constants` or `redux-injectors`                     | `utils/injectors` (`injectReducer`, `injectSaga`, `useInjectReducer`, `useInjectSaga`, `DAEMON`, …)                                                               | import paths rewritten; HOC and hook forms both still work                                                                                          |
| immer              | `import produce from 'immer'`                                                                         | `import { produce } from 'immer'`                                                                                                                                 | codemod                                                                                                                                             |
| Helmet             | `react-helmet` `<Helmet>`                                                                             | `react-helmet-async` + `<HelmetProvider>` around `<App/>`                                                                                                         | import rename; provider inserted in `app.js`                                                                                                        |
| react-intl         | v2: `addLocaleData`, `react-intl/locale-data/*`, `injectIntl`/`intlShape`, template-literal ids       | v12: no locale data, `useIntl()`, `defaultLocale` on `IntlProvider`, **string-literal ids** (`@formatjs/cli` extracts them)                                       | locale-data lines removed; ids rewritten from the file's `scope` const; `injectIntl`/`intlShape` → WARN                                             |
| Message extraction | `babel-plugin-react-intl`                                                                             | `@formatjs/cli extract --format simple`                                                                                                                           | new `internals/scripts/extract-intl.js`                                                                                                             |
| styled-components  | v4 filters unknown props from DOM elements                                                            | v6 forwards every prop; use transient `$props` or `shouldForwardProp`; `.attrs` and `as` unchanged                                                                | tests asserting "does not adopt an invalid attribute" removed from the boilerplate; review your own                                                 |
| prop-types         | runtime warnings                                                                                      | React 19 ignores `propTypes` at runtime; ESLint `react/prop-types` still enforces them                                                                            | tests that spy on the warning → WARN                                                                                                                |
| Tests              | Jest + Babel, `react-test-renderer`, `cleanup` from RTL, mocks assigned onto imported modules         | Vitest 5 (`vitest.config.mjs`, Jest-compatible `describe/it/expect`, `vi.fn`/`vi.mock`), `@testing-library/react` 16; lazy routes need `await waitFor(...)`       | `jest.*` → `vi.*`, namespace-assigned mocks → hoisted `vi.mock`, `cleanup` removed; `done` callbacks, `requireActual`, `react-test-renderer` → WARN |
| Hot reload         | `react-hot-loader` (`hot(App)`, `/patch`, `/babel`)                                                   | `react-refresh` + `@pmmmwh/react-refresh-webpack-plugin`                                                                                                          | `hot()` wrapper and imports removed                                                                                                                 |
| PWA                | `offline-plugin` + `webpack-pwa-manifest`                                                             | dependency-free `internals/webpack/ServiceWorkerPlugin.js` (precaches the build, offline navigation fallback) + static `app/manifest.json`                        | runtime install block replaced by `navigator.serviceWorker.register`                                                                                |
| Assets             | `file-loader`/`url-loader`/`svg-url-loader`/`image-webpack-loader`, `!file-loader?…!` import prefixes | webpack 5 asset modules                                                                                                                                           | import prefixes stripped; add `image-minimizer-webpack-plugin` + `sharp` yourself if you need image optimisation                                    |
| Lint               | ESLint 5 + airbnb `.eslintrc.js`, stylelint processor, `circular-dependency-plugin`                   | ESLint 10 flat `eslint.config.js` (recommended sets + the same rule block, `import/no-cycle` replaces the webpack plugin), stylelint 18 + `postcss-styled-syntax` | files replaced; move any custom rules into `eslint.config.js`                                                                                       |
| Server             | Express 4, `app.get('*')`, `chalk`, `ip`, `ngrok`                                                     | Express 5 (`'/{*splat}'`, regex routes), `util.styleText`, `os.networkInterfaces`, `@ngrok/ngrok` (needs `NGROK_AUTHTOKEN`)                                       | `server/` replaced; re-add your API middleware from the backup                                                                                      |
| i18n modules       | `app/i18n.js` in CommonJS (`require`/`exports`)                                                       | ES modules; `DEFAULT_LOCALE`/`appLocales` live in `app/locales.js`                                                                                                | converted automatically                                                                                                                             |
| lodash             | `babel-plugin-lodash` cherry-picked imports                                                           | plugin removed (unmaintained, pulled in deprecated packages); the boilerplate itself no longer uses lodash                                                        | your own `lodash` dependency is kept: import per method (`lodash/get`) or switch to `lodash-es` to keep bundles small                               |
| Node guard         | none                                                                                                  | every npm script and the pre-commit hook check the Node version and print how to switch; `.npmrc` sets `engine-strict`                                            | files replaced                                                                                                                                      |
| Git hooks          | `pre-commit` package or husky 3                                                                       | husky 9 (`.husky/pre-commit`) + lint-staged 17                                                                                                                    | files replaced                                                                                                                                      |
| CI                 | Travis / AppVeyor                                                                                     | GitHub Actions (`.github/workflows/ci.yml`)                                                                                                                       | files replaced                                                                                                                                      |

### Things the script cannot do for you (it prints them as WARN)

- `withRouter(...)`, `useHistory()`, `useRouteMatch()` → use `useNavigate`, `useLocation`, `useParams`.
- Route props (`props.match`, `props.history`) → hooks.
- `injectIntl` / `intlShape` → `const intl = useIntl();`.
- `history.push` called from sagas → `yield put(push('/path'))` with `push` from `redux-first-history`.
- Class components using `contextType = ReactReduxContext` other than the injectors.
- Custom middleware / enhancers you had in `configureStore.js` → add them to the `middleware` callback.
- Custom Express middleware in `server/` → copy from `.v5-migration-backup/server/`.
- Custom webpack loaders/plugins in `internals/webpack/*` → port them to the new configs.
- Snapshot tests: snapshots are regenerated in Vitest's format, `jest-styled-components` replaces generated class hashes with stable `c0`, `c1` placeholders and prints the CSS, and `FormattedMessage` no longer wraps text in a `<span>`. Run `npx vitest run -u` once and review the diff.
- Tests that use a `done` callback, `jest.requireActual`, automocks or `__mocks__` folders: see the [Vitest migration guide](https://vitest.dev/guide/migration).

## Your own dependencies

Apps built on the boilerplate usually carry dozens of packages that were pinned years ago because
the old Node/React versions could not take anything newer. `internals/migration/upgrade-deps.mjs`
handles those generically; the migration script runs it, and you can run it alone on any project:

```bash
node internals/migration/upgrade-deps.mjs /absolute/path/to/your-app            # rewrite package.json
node internals/migration/upgrade-deps.mjs /absolute/path/to/your-app --dry-run  # report only
```

For every package that is not part of the boilerplate it:

1. **Swaps dead or renamed packages for their successor** using the `REPLACEMENTS` table in the
   script: `@material-ui/*` → `@mui/*` + Emotion, `react-router-redux` → `redux-first-history`,
   `react-loadable` → `React.lazy`, `react-query` → `@tanstack/react-query`, `react-table` →
   `@tanstack/react-table`, `react-apollo`/`apollo-boost` → `@apollo/client`, `node-sass` → `sass`,
   `enzyme` → Testing Library, `recompose` → hooks, `extract-text-webpack-plugin` →
   `mini-css-extract-plugin`, and so on. Add your own entries to the table; each entry may carry a
   note and a codemod command that runs after `npm install`.
2. **Resolves the newest stable version that fits the new stack.** It reads the package's
   `peerDependencies`, `peerDependenciesMeta` and `engines.node` from the registry and checks them
   against the versions actually in your `package.json` (React 19, react-dom, redux, styled-components,
   webpack, vitest …) and against Node 24. If `latest` does not fit it walks down the published versions
   and picks the highest one that does, and tells you what blocked `latest`. It runs two passes so that
   packages whose acceptable range depends on a sibling being upgraded in the same run (Font Awesome
   core + react-fontawesome, Emotion + MUI) land on the right pair.
3. **Re-adds webpack rules** for `.scss`, `.less` or `.styl` when the matching loader is present,
   since `internals/webpack/` is replaced by the v5 configs.
4. **Reports** every upgrade, every major-version jump with a link to the project's releases page,
   every deprecation notice from the registry, and anything it could not resolve (kept at the old
   version so you can decide).

What it cannot do: rewrite your code for a library's new API. Read the release notes it links for
each major jump; the common ones (react-select 3 → 5, react-datepicker 2 → 9, react-toastify 5 → 11,
axios 0.x → 1.x, Font Awesome 5 → 7) each have a short upgrade guide.

## Material-UI v4 → MUI v9

`@material-ui/core` (v4) has not been maintained since 2021. When it is present the script:

1. Removes `@material-ui/core`, `@material-ui/icons`, `@material-ui/lab`, `@material-ui/styles`.
2. Adds `@mui/material`, `@emotion/react`, `@emotion/styled` (plus `@mui/icons-material` / `@mui/lab`
   when the v4 equivalents were present), resolving the latest versions from npm at run time.
3. After `npm install`, runs the official codemod that does the bulk of the v4 → v5 work:

   ```bash
   npx @mui/codemod@latest v5.0.0/preset-safe app
   ```

4. Prints the remaining manual steps:
   - `makeStyles` / `withStyles` / `createStyles` come from the removed `@mui/styles` package. Rewrite them with
     `styled()` from `@mui/material/styles` or the `sx` prop. (Temporary bridge: `npm i @mui/styles`, React 18 only — not an option on React 19.)
   - `createMuiTheme` → `createTheme`; `ThemeProvider` from `@mui/material/styles`; `adaptV4Theme` is gone.
   - Then step through each later major with its codemods and guide, in order. Run
     `npx @mui/codemod@latest --help` to list the transforms that exist for your installed version:
     - v6: https://mui.com/material-ui/migration/upgrade-to-v6/ (`Grid` → `Grid2` props, `styled` theme typing, removed `Hidden`)
     - v7: https://mui.com/material-ui/migration/upgrade-to-v7/ (`Grid2` renamed back to `Grid`, lab components moved)
     - v8 and v9: https://mui.com/material-ui/migration/ (follow the "Upgrade to v8" / "Upgrade to v9" pages)
   - Because the boilerplate uses styled-components, keep MUI on Emotion (its default). Mixing the two engines is
     supported; do not install `@mui/styled-engine-sc` unless you are prepared to configure the `styled-engine` alias in
     `internals/webpack/webpack.base.babel.js` and `vitest.config.mjs`.

## Create React App template

Create React App is deprecated and `react-boilerplate-cra-template` is archived. The same command
detects these apps (a `src/` folder and `react-scripts`) and upgrades them in place:

```bash
npx react-boilerplate-upgrade
```

Your structure stays as it is: `src/`, TypeScript, i18next, slices, sagas, generators, and yarn, pnpm
or npm, whichever you use. What changes is underneath:

| Area                      | Before                                             | After                                                                                                   | Script                                                           |
| ------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Build and dev server      | `react-scripts` (webpack 5, Jest 27)               | Vite 8, output still in `build/`, port 3000                                                             | `vite.config.mts`; `public/index.html` moves to the project root |
| Environment variables     | `process.env.REACT_APP_*`, `PUBLIC_URL`            | unchanged, filled in by `vite.config.mts`                                                               | nothing to change in your code or `.env` files                   |
| TypeScript                | 4.x, `baseUrl: ./src`                              | 6.x, `paths` for each folder in `src/`                                                                  | `tsconfig.json` rewritten, your strictness settings kept         |
| Type check on build       | fork-ts-checker, skips tests                       | `checkTs` runs before `vite build`, skips tests; `checkTs:all` includes them                            | scripts                                                          |
| `redux-injectors`         | React 18 at most                                   | `src/utils/injectors.tsx`, same API, typed, no dependencies                                             | imports rewritten                                                |
| `styled-components/macro` | Babel macro                                        | `styled-components` 6; unknown props are still filtered, through `StyleSheetManager` in `ThemeProvider` | imports rewritten                                                |
| SVG components            | `import { ReactComponent as Icon } from './i.svg'` | `import Icon from './i.svg?react'`                                                                      | rewritten                                                        |
| Tests                     | Jest, shallow renderer                             | Vitest 5, `renderWithProviders()` from `src/utils/test-utils.tsx`                                       | rewritten; `done` callbacks are reported                         |
| Redux Toolkit             | 1.x                                                | 2.x                                                                                                     | `configureStore` and root reducer adapted                        |
| Lint                      | `react-app` preset, `.eslintrc.js`                 | ESLint 10 flat config, stylelint 18                                                                     | stylistic findings start as warnings                             |
| Generators                | plop 2, ts-node                                    | plop 4, tsx; the folder question is a plain text input                                                  | adapted                                                          |

At the end the script type checks the project and lists what is left with file and line. Problems
that were there before the upgrade show up as well, so compare with your old `checkTs` output.

Worth knowing:

- Snapshots are written from scratch, because the shallow renderer no longer exists. Review them once.
- `.only` in a test now fails in CI. It used to hide the other tests in that file silently.
- If your app relied on `src/setupProxy.js`, move those rules to `server.proxy` in `vite.config.mts`.

## Verifying the migrated app

```bash
nvm use 24
npm install                # must succeed without --legacy-peer-deps
npm run lint
npx vitest run -u          # write the new snapshots once, then review `git diff`
npm test                   # lint + tests + coverage thresholds
npm run build
npm start                  # dev server with react-refresh at http://localhost:3000
npm run start:prod
npm run generate           # component / container / language generators
npm run extract-intl
```

Delete `.v5-migration-backup/` once everything is green.

### Check that it still looks the same

Tests tell you that the logic survived. They do not tell you that a page still
looks right. Build the old version and the new version, run both, and compare
screenshots of the same pages.

Two things make this check catch more:

- **Take each screenshot at a phone width too.** Many layout changes only happen
  inside media queries, and a desktop screenshot never sees them.
- **Wait for the fonts.** If the screenshot is taken while a fallback font is
  still showing, both versions can match on the fallback, and the check passes
  without looking at your real fonts.

The script below does both. Install its tools without adding them to your
`package.json`:

```bash
npm install --no-save playwright pixelmatch pngjs
npx playwright install chromium
```

Save this as `compare-screenshots.mjs` in your app:

```js
// node compare-screenshots.mjs <old app URL> <new app URL> [/path ...]
import fs from 'node:fs';
import { chromium } from 'playwright';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const [before, after, ...paths] = process.argv.slice(2);
const pages = paths.length ? paths : ['/'];
const widths = { desktop: 1280, phone: 390 };

const browser = await chromium.launch();
fs.mkdirSync('screenshots', { recursive: true });
let changed = 0;

async function shoot(base, pathname, width) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: 'reduce',
  });
  await page.goto(new URL(pathname, base).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const image = PNG.sync.read(
    await page.screenshot({ fullPage: true, animations: 'disabled' }),
  );
  await page.close();
  return image;
}

for (const pathname of pages) {
  for (const [name, width] of Object.entries(widths)) {
    const a = await shoot(before, pathname, width);
    const b = await shoot(after, pathname, width);
    const slug = pathname.replace(/^\/|\/$/g, '').replace(/\W+/g, '-');
    const file = `screenshots/${slug || 'home'}-${name}.png`;
    if (a.width !== b.width || a.height !== b.height) {
      changed += 1;
      fs.writeFileSync(file, PNG.sync.write(b));
      console.log(
        `${pathname} at ${name} width: page size changed (${a.height}px to ${b.height}px tall), see ${file}`,
      );
      continue;
    }
    const diff = new PNG({ width: a.width, height: a.height });
    const pixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
      threshold: 0.1,
    });
    if (pixels) {
      changed += 1;
      fs.writeFileSync(file, PNG.sync.write(diff));
    }
    console.log(
      `${pathname} at ${name} width: ${pixels ? `${pixels} pixels changed, see ${file}` : 'same'}`,
    );
  }
}
await browser.close();
process.exitCode = changed ? 1 : 0;
```

Run the old version from the backup on one port and the new version on another,
then pass both addresses and the pages you want to check:

```bash
node compare-screenshots.mjs http://localhost:3000 http://localhost:3001 / /features
```

Pages that differ are saved in `screenshots/`, with the changed pixels marked in
red. Pages that load live data or show the current time will always differ, so
leave those out or compare them by eye.
