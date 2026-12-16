/**
 * Source changes for apps made with react-boilerplate-cra-template.
 * Each codemod is idempotent and gets the file's content and relative path.
 */

import fs from 'node:fs';
import path from 'node:path';

const isTest = file => /\.(test|spec)\.[jt]sx?(\.hbs)?$/.test(file);

/** Add a named import, merging with an existing import from the same module. */
const addImport = (src, statement) => {
  if (src.includes(statement)) return src;
  const imports = [...src.matchAll(/^import [^;]*?;[ \t]*\n/gm)];
  if (!imports.length) return `${statement}\n${src}`;
  const last = imports.at(-1);
  const at = last.index + last[0].length;
  return `${src.slice(0, at)}${statement}\n${src.slice(at)}`;
};

export const codemods = [
  {
    name: 'styled-components/macro → styled-components',
    apply: src =>
      src.replace(/(['"])styled-components\/macro\1/g, '$1styled-components$1'),
  },
  {
    name: 'redux-injectors → utils/injectors',
    apply: (src, file) =>
      file.endsWith('utils/injectors.tsx')
        ? src
        : src.replace(
            /(from\s+)(['"])redux-injectors\2/g,
            '$1$2utils/injectors$2',
          ),
  },
  {
    name: 'SVG components: ReactComponent → ?react',
    apply: src =>
      src
        .replace(
          /^import (\w+), \{\s*ReactComponent as (\w+),?\s*\} from (['"])([^'"]+\.svg)\3;?/gm,
          'import $1 from $3$4$3;\nimport $2 from $3$4?react$3;',
        )
        .replace(
          /^import \{\s*ReactComponent as (\w+),?\s*\} from (['"])([^'"]+\.svg)\2;?/gm,
          'import $1 from $2$3?react$2;',
        ),
  },
  {
    name: 'tests: `.only` removed, so the other tests in those files run again',
    apply: (src, file) =>
      isTest(file) ? src.replace(/\b(it|test|describe)\.only\(/g, '$1(') : src,
  },
  {
    name: 'polyfills removed',
    apply: src =>
      src.replace(/^import ['"]react-app-polyfill\/[^'"]+['"];?\n/gm, ''),
  },
  {
    name: 'hot reloading: module.hot → import.meta.hot',
    apply: src => src.replace(/\bmodule\.hot\b/g, 'import.meta.hot'),
  },
  {
    name: 'Redux Toolkit 2: enhancers and middleware',
    apply: src => {
      if (!/\bconfigureStore\s*\(/.test(src)) return src;
      let next = src
        // shorthand `enhancers,` inside configureStore({...})
        .replace(
          /(configureStore\s*\(\s*\{[\s\S]*?\n[ \t]*)enhancers,(?=[ \t]*\n)/,
          '$1enhancers: getDefaultEnhancers => getDefaultEnhancers().concat(enhancers),',
        )
        .replace(
          /(\w+) => \[\s*\.\.\.\1\(([^()]*)\),\s*\.\.\.(\w+),?\s*\]/g,
          '$1 => $1($2).concat($3)',
        );
      // the boilerplate's createReducer returned an untyped identity function
      return next;
    },
  },
  {
    name: 'React 19 types',
    apply: (src, file) => {
      if (!/\.(tsx?|hbs)$/.test(file)) return src;
      return src
        .replace(
          /(?<![\w.])JSX\.(Element|IntrinsicElements|ElementType)\b/g,
          'React.JSX.$1',
        )
        .replace(/\bReact\.ReactChild\b/g, 'React.ReactElement')
        .replace(/\bReact\.(?:VFC|VoidFunctionComponent)\b/g, 'React.FC')
        .replace(/\bReact\.ReactText\b/g, '(string | number)');
    },
  },
  {
    name: 'web-vitals: current API',
    apply: (src, file, { files }) =>
      /src\/reportWebVitals\.ts$/.test(file) && src.includes('getFID')
        ? fs.readFileSync(path.join(files, 'reportWebVitals.ts'), 'utf8')
        : src,
  },
  {
    name: 'tests: Jest → Vitest',
    apply: (src, file, { files }) => {
      if (!isTest(file) && !/setupTests\.[jt]s$/.test(file)) return src;
      // The template's request test relied on `done` callbacks, which Vitest
      // does not have
      if (
        /utils\/__tests__\/request\.test\.ts$/.test(file) &&
        /'\/thisurliscorrect'[\s\S]*\bdone\b/.test(src)
      )
        return fs.readFileSync(path.join(files, 'request.test.ts'), 'utf8');
      let next = src
        .replace(/\bjest\.(?=[a-zA-Z]+\s*[(<])/g, 'vi.')
        .replace(
          /\bjest\.(Mock|MockedFunction|Mocked|SpyInstance)\b/g,
          (_, t) => (t === 'SpyInstance' ? 'MockInstance' : t),
        )
        .replace(/^import ['"]whatwg-fetch['"];?\n/gm, '')
        .replace(
          /(['"])@testing-library\/jest-dom(?:\/extend-expect)?\1/g,
          '$1@testing-library/jest-dom/vitest$1',
        )
        .replace(
          /(['"])jest-styled-components\1/g,
          '$1jest-styled-components/vitest$1',
        );
      const types = [
        ...src.matchAll(/\bjest\.(Mock|MockedFunction|Mocked|SpyInstance)\b/g),
      ].map(m => (m[1] === 'SpyInstance' ? 'MockInstance' : m[1]));
      if (types.length)
        next = addImport(
          next,
          `import type { ${[...new Set(types)].join(', ')} } from 'vitest';`,
        );
      return next;
    },
  },
  {
    name: 'tests: shallow and test renderer → Testing Library',
    apply: (src, file) => {
      if (!isTest(file) || !src.includes('react-test-renderer')) return src;
      let next = src;
      if (/from ['"]react-test-renderer\/shallow['"]/.test(next)) {
        const renderer = next.match(/const (\w+) = createRenderer\(\);\n+/);
        if (!renderer) return src;
        const name = renderer[1];
        next = next
          .replace(
            /import \{ createRenderer \} from (['"])react-test-renderer\/shallow\1;/,
            'import { renderWithProviders } from $1utils/test-utils$1;',
          )
          .replace(renderer[0], '')
          .replace(
            new RegExp(
              `([ \\t]*)${name}\\.render\\(([\\s\\S]*?)\\);\\n\\s*const (\\w+) = ${name}\\.getRenderOutput\\(\\);`,
              'g',
            ),
            // <App /> brings its own router
            (_, indent, ui, output) =>
              `${indent}const ${output} = renderWithProviders(${ui}${/<App\b/.test(ui) ? ', { router: false }' : ''}).container.innerHTML;`,
          );
        // snapshots read better as elements than as one line of HTML
        next = next.replace(
          /const (\w+) = renderWithProviders\(([^;]*)\)\.container\.innerHTML;(\s*)expect\(\1\)\.toMatchSnapshot\(\);/g,
          'const { container } = renderWithProviders($2);$3expect(container.firstChild).toMatchSnapshot();',
        );
      }
      if (/^import renderer from ['"]react-test-renderer['"];?$/m.test(next)) {
        next = next
          .replace(
            /^import renderer from (['"])react-test-renderer\1;?$/m,
            'import { render } from $1@testing-library/react$1;',
          )
          .replace(/\brenderer\.create\(/g, 'render(')
          .replace(/\.toJSON\(\)/g, '.container.firstChild')
          .replace(
            /expect\((\w+)\.root\.findByType\(Link\)\)\.toBeDefined\(\)/g,
            "expect($1.getAllByRole('link')).not.toHaveLength(0)",
          );
        if (!/<Link\b/.test(next))
          next = next.replace(/^import \{ Link \} from .*\n/m, '');
      }
      return next;
    },
  },
  {
    name: 'styled-components 6: keep filtering unknown props',
    apply: (src, file) => {
      // v6 passes every prop on to the DOM, where v5 dropped unknown ones.
      // This is the setting styled-components recommends to keep that.
      if (
        !/styles\/theme\/ThemeProvider\.tsx$/.test(file) ||
        src.includes('StyleSheetManager')
      )
        return src;
      const next = src.replace(
        /([ \t]*)(<OriginalThemeProvider theme=\{theme\}>[\s\S]*?<\/OriginalThemeProvider>)/,
        '$1<StyleSheetManager shouldForwardProp={shouldForwardProp}>\n$1    $2\n$1</StyleSheetManager>',
      );
      if (next === src) return src;
      return next
        .replace(
          /import \{ ThemeProvider as OriginalThemeProvider \} from (['"])styled-components\1;?/,
          'import isPropValid from $1@emotion/is-prop-valid$1;\nimport {\n    StyleSheetManager,\n    ThemeProvider as OriginalThemeProvider,\n} from $1styled-components$1;',
        )
        .replace(
          /\n(export const ThemeProvider)/,
          "\n// Only pass valid HTML attributes on to DOM elements\nconst shouldForwardProp = (prop: string, target: unknown) =>\n    typeof target !== 'string' || isPropValid(prop);\n\n$1",
        );
    },
  },
  {
    name: 'redux: typed root reducer',
    apply: (src, file) => {
      if (
        !/store\/reducers\.ts$/.test(file) ||
        src.includes('Reducer<RootState>')
      )
        return src;
      const next = src
        .replace(
          /return state => state;/,
          'return ((state: RootState) => state) as Reducer<RootState>;',
        )
        .replace(
          /return combineReducers\(\{(\s*)\.\.\.injectedReducers,(\s*)\}\);/,
          'return combineReducers({$1...injectedReducers,$2}) as unknown as Reducer<RootState>;',
        );
      if (next === src) return src;
      return next.replace(
        /import \{ combineReducers \} from (['"])@reduxjs\/toolkit\1;?/,
        'import { combineReducers, type Reducer } from $1@reduxjs/toolkit$1;\nimport type { RootState } from $1types$1;',
      );
    },
  },
  {
    name: 'i18next: typed translation helper',
    apply: (src, file) =>
      /utils\/messages\.ts$/.test(file)
        ? src
            .replace(
              '(id: string, ...rest: any[]): [string, ...any[]] =>',
              '(id: string, ...rest: any[]): [string, string] =>',
            )
            .replace(
              /return \[id, \.\.\.rest\];?/,
              'return [id, ...rest] as unknown as [string, string];',
            )
        : src,
  },
  {
    name: 'template tests: current library behaviour',
    apply: (src, file) => {
      // styled-components returns compact CSS
      if (/styles\/__tests__\/media\.test\.ts$/.test(file))
        return src.replace(
          /expect\(mediaQuery\)\.toMatch\(cssVersion\);/,
          "const compact = (text: string) => text.replace(/[\\s;]/g, '');\n        expect(compact(mediaQuery)).toBe(compact(cssVersion));",
        );
      // jsdom implements matchMedia
      if (/theme\/__tests__\/utils\.test\.ts$/.test(file))
        return src.replace(
          'expect(utils.isSystemDark).toBeUndefined()',
          'expect(utils.isSystemDark).toBe(false)',
        );
      if (/GithubRepoForm\/__tests__\/index\.test\.tsx$/.test(file))
        return (
          src
            // React applies store updates in a batch, so wait for the result
            .replace(
              /(when state is loading', )\(\) => \{([\s\S]*?)(expect\(component\.container\.querySelector\('circle'\)\)\.toBeInTheDocument\(\));/,
              '$1async () => {$2await waitFor(() =>\n            $3,\n        );',
            )
            .replace(/(getState\(\)\.githubRepoForm)\.loading/g, '$1?.loading')
        );
      return src;
    },
  },
  {
    name: 'generators: current plop',
    apply: (src, file) => {
      if (!/^internals\/(generators|testing)\//.test(file)) return src;
      return (
        src
          .replace(/^import inquirer from ['"]inquirer['"];\n/gm, '')
          .replace(/^inquirer\.registerPrompt\(.*\);\n+/gm, '')
          // a plain question instead of the unmaintained directory browser
          .replace(
            /type: 'directory',(\s*name: [^\n]+\n\s*)message: '([^']*)',(\s*)basePath: [^\n]+\n(\s*)\} as any/g,
            "type: 'input',$1message: '$2 (folder inside src/app)',$3default: 'components',\n$4}",
          )
          // node-plop loads asynchronously now
          .replace(
            /^const plop = nodePlop\((.*)\);\n((?:^const \w+ = plop\.getGenerator\(.*\n)+)([\s\S]*?\(async function \(\) \{\n)/m,
            (_, file, generators, rest) => {
              const names = [...generators.matchAll(/^const (\w+) =/gm)].map(
                m => m[1],
              );
              return `let ${names.map(n => `${n}: PlopGenerator`).join(', ')};\n${rest}  const plop = await nodePlop(${file});\n${generators.replace(/^const /gm, '  ')}`;
            },
          )
          .replace(
            /^import rimraf from ['"]rimraf['"];/m,
            "import { rimraf } from 'rimraf';",
          )
          .replace(/^export const enum /gm, 'export enum ')
      );
    },
  },
];

export const manualChecks = [
  {
    test: /\b(?:it|test|beforeEach|afterEach)\((?:[^\n]*), (?:\(?done\)?) =>/,
    message:
      'Vitest has no `done` callback: return a promise or use async/await',
  },
  {
    test: /react-test-renderer/,
    message:
      'react-test-renderer is gone in React 19: use renderWithProviders() from utils/test-utils',
  },
  {
    test: /\bjest\.\w+/,
    message:
      'Jest API without a Vitest equivalent: see https://vitest.dev/guide/migration',
  },
  {
    files: /^src\//,
    test: /^(?!\s*(?:\/\/|\*)).*(?<![\w.])require\(['"]/m,
    message: 'Vite does not support require() in application code: use import',
  },
];
