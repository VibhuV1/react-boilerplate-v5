/**
 * Upgrade an app made with react-boilerplate-cra-template.
 *
 * Create React App is deprecated and the template is archived, so this swaps
 * `react-scripts` for Vite and Vitest and brings the rest up to date. The app's
 * own structure stays: src/, TypeScript, i18next, slices, sagas, generators and
 * the team's package manager.
 *
 * Called by ../migrate-to-v5.mjs, which detects these apps.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { styleText } from 'node:util';
import {
  installDependencies,
  printReport,
  upgradeDependencies,
} from '../upgrade-deps.mjs';
import { codemods, manualChecks } from './codemods.mjs';

const require = createRequire(import.meta.url);
const semver = require('semver');

const BACKUP = '.v5-migration-backup';
const FILES = path.join(import.meta.dirname, 'files');

/** Replaced by the new toolchain, or bundled with a package that now has types. */
const REMOVED = [
  'react-scripts',
  'react-app-polyfill',
  'react-test-renderer',
  'redux-injectors',
  'eslint-config-react-app',
  'eslint-plugin-react',
  'eslint-plugin-react-app',
  'stylelint-config-styled-components',
  'stylelint-processor-styled-components',
  'ts-node',
  'inquirer',
  'inquirer-directory',
  'serve',
  'whatwg-fetch',
  'node-fetch',
  '@types/jest',
  '@types/react-redux',
  '@types/react-test-renderer',
  '@types/rimraf',
  '@types/styled-components',
  '@types/testing-library__jest-dom',
  '@types/webpack',
  '@types/webpack-env',
  '@types/react-router-dom',
];

const sorted = object =>
  Object.fromEntries(
    Object.entries(object).sort(([a], [b]) => a.localeCompare(b)),
  );

export async function migrateCra({ target, boilerplate, flags }) {
  const dry = flags.has('--dry-run');
  const t = (...p) => path.join(target, ...p);
  const exists = p => fs.existsSync(p);
  const read = p => fs.readFileSync(p, 'utf8');
  const write = (p, content) => {
    if (dry) return;
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
  };
  const log = msg => console.log(msg);
  const ok = msg => log(styleText('green', ` ✓ ${msg}`));
  const info = msg => log(styleText('blue', ` • ${msg}`));
  const warnings = [];
  const warn = (file, line, msg) => warnings.push({ file, line, msg });
  const fail = msg => {
    console.error(styleText('red', ` ✘ ${msg}`));
    process.exit(1);
  };

  info('detected: react-boilerplate-cra-template (Create React App)');

  /* ---------------------------------------------------------------- */
  /* 1. Preflight                                                      */
  /* ---------------------------------------------------------------- */
  if (!flags.has('--allow-dirty') && !dry) {
    let dirty;
    try {
      dirty = execSync('git status --porcelain', {
        cwd: target,
        stdio: ['ignore', 'pipe', 'ignore'],
      })
        .toString()
        .trim();
    } catch {
      fail(
        'target is not a git repository (pass --allow-dirty to proceed anyway)',
      );
    }
    if (dirty)
      fail(
        'target git working tree is not clean (commit or stash first, or pass --allow-dirty)',
      );
  }
  if (exists(t('src/index.js')) && !exists(t('src/index.tsx')))
    info('JavaScript entry point found');

  const manager = exists(t('yarn.lock'))
    ? 'yarn'
    : exists(t('pnpm-lock.yaml'))
      ? 'pnpm'
      : 'npm';
  const run = manager === 'npm' ? 'npm run' : manager;
  const pkg = JSON.parse(read(t('package.json')));
  pkg.dependencies ||= {};
  pkg.devDependencies ||= {};

  /* ---------------------------------------------------------------- */
  /* 2. Backup                                                         */
  /* ---------------------------------------------------------------- */
  const toBackup = [
    'package.json',
    'yarn.lock',
    'package-lock.json',
    'pnpm-lock.yaml',
    'tsconfig.json',
    '.eslintrc.js',
    '.eslintrc.json',
    '.eslintrc',
    '.stylelintrc',
    '.babel-plugin-macrosrc.js',
    '.nvmrc',
    '.gitignore',
    '.husky',
    'public/index.html',
    'internals',
    'src',
  ];
  if (!dry) {
    for (const rel of toBackup)
      if (exists(t(rel)))
        fs.cpSync(t(rel), t(BACKUP, rel), { recursive: true });
    const ignore = exists(t('.gitignore')) ? read(t('.gitignore')) : '';
    const missing = [
      `${BACKUP}/`,
      'build/',
      'coverage/',
      'node_modules/',
    ].filter(
      line =>
        !ignore.split('\n').some(l => l.trim().replace(/^\//, '') === line),
    );
    if (missing.length)
      write(
        t('.gitignore'),
        `${ignore.replace(/\n*$/, ignore ? '\n' : '')}${missing.join('\n')}\n`,
      );
  }
  if (!dry) ok(`backup written to ${BACKUP}/`);

  /* ---------------------------------------------------------------- */
  /* 3. package.json                                                   */
  /* ---------------------------------------------------------------- */
  // CRA lists its tools under "dependencies", because some hosts prune
  // devDependencies before building. Put the new tools in the same place.
  const toolSection = pkg.dependencies['react-scripts']
    ? 'dependencies'
    : 'devDependencies';
  for (const section of ['dependencies', 'devDependencies'])
    for (const name of REMOVED) delete pkg[section][name];

  const v5 = JSON.parse(read(path.join(boilerplate, 'package.json')));
  const v5Versions = { ...v5.dependencies, ...v5.devDependencies };
  const { tools } = JSON.parse(
    read(path.join(import.meta.dirname, 'versions.json')),
  );
  info('resolving versions (npm registry)…');
  /** Newest version of `name` within the major this upgrade was tested with. */
  const newest = (name, major) => {
    const out = JSON.parse(
      execFileSync('npm', ['view', `${name}@${major}`, 'version', '--json'], {
        encoding: 'utf8',
      }),
    );
    return Array.isArray(out) ? [...out].sort(semver.compare).at(-1) : out;
  };
  const pinned = {};
  const pin = (name, version, section) => {
    const current = ['dependencies', 'devDependencies'].find(s => pkg[s][name]);
    pkg[current || section][name] = version;
    pinned[name] = version;
  };
  for (const [name, major] of Object.entries(tools))
    pin(name, v5Versions[name] || newest(name, major), toolSection);
  // Packages the app shares with the boilerplate get the tested version
  for (const name of Object.keys({
    ...pkg.dependencies,
    ...pkg.devDependencies,
  }))
    if (v5Versions[name] && !pinned[name]) pin(name, v5Versions[name]);
  pin('redux', v5Versions.redux, 'dependencies');

  const report = upgradeDependencies(pkg, {
    pinned,
    nodeVersion: process.versions.node,
    log: m => process.stderr.write(`${styleText('gray', m)}\n`),
  });
  [...report.unresolved, ...report.notes].forEach(m =>
    warn('package.json', 1, m),
  );

  const scripts = { ...pkg.scripts };
  for (const name of ['eject', 'cleanAndSetup']) delete scripts[name];
  Object.assign(scripts, {
    start: 'vite',
    build: `${run} checkTs && vite build`,
    'start:prod': `${run} build && vite preview`,
    test: 'vitest',
    checkTs: 'tsc --noEmit -p tsconfig.build.json',
    'checkTs:all': 'tsc --noEmit',
    eslint: 'eslint',
    lint: `${run} eslint src`,
    'lint:fix': `${run} eslint${manager === 'npm' ? ' --' : ''} --fix src`,
    'lint:css': 'stylelint "src/**/*.{ts,tsx,css}"',
  });
  if (exists(t('internals/generators/plopfile.ts')))
    scripts.generate =
      'cross-env NODE_OPTIONS=--import=tsx plop --plopfile internals/generators/plopfile.ts';
  if (scripts['test:generators'])
    scripts['test:generators'] =
      'tsx ./internals/testing/generators/test-generators.ts';
  pkg.scripts = scripts;
  if (
    scripts.generate &&
    !pkg.dependencies['cross-env'] &&
    !pkg.devDependencies['cross-env']
  )
    pkg[toolSection]['cross-env'] = v5Versions['cross-env'];
  pkg.engines = { ...pkg.engines, node: v5.engines.node };

  const coverage = { provider: 'v8' };
  if (pkg.jest) {
    const patterns = pkg.jest.collectCoverageFrom || [];
    coverage.include = patterns.filter(p => !p.startsWith('!'));
    coverage.exclude = [
      ...patterns.filter(p => p.startsWith('!')).map(p => p.slice(1)),
      'src/**/__tests__/**',
    ];
    if (pkg.jest.coverageThreshold?.global)
      coverage.thresholds = pkg.jest.coverageThreshold.global;
    const other = Object.keys(pkg.jest).filter(
      k => !['collectCoverageFrom', 'coverageThreshold'].includes(k),
    );
    if (other.length)
      warn(
        'package.json',
        1,
        `jest settings to carry over to vite.config.mts by hand: ${other.join(', ')}`,
      );
  }
  const homepage = pkg.homepage
    ? `${new URL(pkg.homepage, 'http://localhost').pathname.replace(/\/*$/, '')}/`
    : '/';
  const proxy =
    typeof pkg.proxy === 'string'
      ? `, proxy: { '/api': { target: ${JSON.stringify(pkg.proxy)}, changeOrigin: true } }`
      : '';
  if (proxy)
    warn(
      'vite.config.mts',
      1,
      'CRA proxied every unknown request; Vite proxies by path. `/api` was assumed, adjust `server.proxy` to your API paths',
    );
  if (exists(t('src/setupProxy.js')))
    warn(
      'src/setupProxy.js',
      1,
      'not used by Vite: move its rules to `server.proxy` in vite.config.mts',
    );
  for (const key of ['eslintConfig', 'jest', 'proxy', 'resolutions'])
    delete pkg[key];
  pkg.dependencies = sorted(pkg.dependencies);
  pkg.devDependencies = sorted(pkg.devDependencies);
  if (!Object.keys(pkg.devDependencies).length) delete pkg.devDependencies;
  const savePackage = () =>
    write(t('package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
  savePackage();
  ok(
    `package.json: react-scripts replaced by Vite, ${report.upgraded.length} of your own packages upgraded`,
  );
  printReport(report, log);

  /* ---------------------------------------------------------------- */
  /* 4. Configuration                                                  */
  /* ---------------------------------------------------------------- */
  const installedFiles = [];
  const install = (from, to, transform = s => s) => {
    write(t(to), transform(read(path.join(FILES, from))));
    installedFiles.push(to);
  };
  install('vite.config.mts', 'vite.config.mts', s =>
    s
      .replace("'__BASE__'", JSON.stringify(homepage))
      .replace("'__PUBLIC_URL__'", JSON.stringify(homepage.replace(/\/$/, '')))
      .replace(', /* PROXY */', proxy)
      .replace('__COVERAGE__', JSON.stringify(coverage)),
  );
  install('eslint.template.mjs', 'eslint.config.mjs');

  // TypeScript 6: `baseUrl` is gone, name the folders in src/ instead
  const aliases = {};
  for (const entry of fs.readdirSync(t('src'), { withFileTypes: true })) {
    if (entry.isDirectory()) {
      aliases[entry.name] = [`./src/${entry.name}`];
      aliases[`${entry.name}/*`] = [`./src/${entry.name}/*`];
    } else if (
      /\.(ts|tsx|js|jsx)$/.test(entry.name) &&
      !/\.d\.ts$/.test(entry.name)
    ) {
      const name = entry.name.replace(/\.\w+$/, '');
      aliases[name] = [`./src/${entry.name}`];
    }
  }
  let oldOptions = {};
  if (exists(t('tsconfig.json'))) {
    const ts = require('typescript');
    const parsed = ts.parseConfigFileTextToJson(
      'tsconfig.json',
      read(t('tsconfig.json')),
    );
    oldOptions = parsed.config?.compilerOptions || {};
  }
  const keep = [
    'noImplicitAny',
    'strict',
    'strictNullChecks',
    'noUnusedLocals',
    'noUnusedParameters',
    'noImplicitReturns',
    'experimentalDecorators',
    'checkJs',
  ];
  const tsconfig = {
    compilerOptions: {
      ...Object.fromEntries(
        keep.filter(k => k in oldOptions).map(k => [k, oldOptions[k]]),
      ),
      target: 'ES2022',
      lib: ['DOM', 'DOM.Iterable', 'ES2022'],
      module: 'ESNext',
      moduleResolution: 'bundler',
      jsx: 'react-jsx',
      types: ['node'],
      allowJs: true,
      skipLibCheck: true,
      esModuleInterop: true,
      resolveJsonModule: true,
      isolatedModules: true,
      noEmit: true,
      noFallthroughCasesInSwitch: true,
      paths: { ...aliases, ...oldOptions.paths },
    },
    include: ['src', 'vite.config.mts'],
  };
  write(t('tsconfig.json'), JSON.stringify(tsconfig, null, 2));
  write(
    t('tsconfig.build.json'),
    JSON.stringify(
      {
        extends: './tsconfig.json',
        exclude: [
          'src/**/__tests__/**',
          'src/**/*.test.*',
          'src/setupTests.ts',
        ],
      },
      null,
      2,
    ),
  );
  installedFiles.push('tsconfig.json', 'tsconfig.build.json');

  for (const rel of [
    '.eslintrc.js',
    '.eslintrc.json',
    '.eslintrc',
    '.babel-plugin-macrosrc.js',
    'yarn.lock',
    'package-lock.json',
    'pnpm-lock.yaml',
    'internals/startingTemplate',
    'internals/scripts/clean.ts',
  ])
    if (!dry) fs.rmSync(t(rel), { recursive: true, force: true });
  if (exists(t('.stylelintrc'))) {
    if (!dry) fs.rmSync(t('.stylelintrc'));
    write(
      t('.stylelintrc.json'),
      read(path.join(boilerplate, '.stylelintrc.json')),
    );
  }
  write(t('.nvmrc'), '24\n');

  // husky 9 no longer needs (and will reject) the shell boilerplate
  if (exists(t('.husky/pre-commit')))
    write(
      t('.husky/pre-commit'),
      read(t('.husky/pre-commit'))
        .replace(/^#!.*\n/, '')
        .replace(/^\. "\$\(dirname.*\n+/m, ''),
    );
  if (pkg.dependencies.husky || pkg.devDependencies?.husky) {
    pkg.scripts.prepare = 'husky';
    savePackage();
  }

  // Vite serves index.html from the project root
  if (exists(t('public/index.html'))) {
    const entry = ['tsx', 'ts', 'jsx', 'js'].find(e =>
      exists(t(`src/index.${e}`)),
    );
    const html = read(t('public/index.html'))
      .replaceAll('%PUBLIC_URL%/', homepage)
      .replaceAll('%PUBLIC_URL%', homepage)
      .replace(
        /\n[ \t]*<!--(?:(?!-->)[\s\S])*(?:%PUBLIC_URL%|npm run build|build step)(?:(?!-->)[\s\S])*-->/g,
        '',
      )
      .replace(
        /([ \t]*)<\/body>/,
        `$1  <script type="module" src="/src/index.${entry}"></script>\n$1</body>`,
      );
    write(t('index.html'), html);
    if (!dry) fs.rmSync(t('public/index.html'));
  }
  ok(
    'configuration: vite.config.mts, tsconfig, ESLint 10, stylelint, index.html',
  );

  /* ---------------------------------------------------------------- */
  /* 5. Source files                                                   */
  /* ---------------------------------------------------------------- */
  const sources = [];
  const walk = dir => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx|js|jsx|hbs)$/.test(e.name)) sources.push(p);
    }
  };
  walk(t('src'));
  if (exists(t('internals'))) walk(t('internals'));

  const usesInjectors = sources.some(f => read(f).includes('redux-injectors'));
  if (usesInjectors) install('injectors.tsx', 'src/utils/injectors.tsx');
  if (sources.some(f => read(f).includes('react-test-renderer')))
    install('test-utils.tsx', 'src/utils/test-utils.tsx');

  const counts = {};
  for (const file of sources) {
    const rel = path.relative(target, file);
    const original = read(file);
    let src = original;
    for (const { name, apply } of codemods) {
      const next = apply(src, rel, { files: FILES });
      if (next !== src) counts[name] = (counts[name] || 0) + 1;
      src = next;
    }
    for (const { test, message, files: only } of manualChecks) {
      if (only && !only.test(rel)) continue;
      const match = src.match(test);
      if (match)
        warn(rel, src.slice(0, match.index).split('\n').length, message);
    }
    if (src !== original) write(file, src);
  }
  Object.entries(counts).forEach(([name, n]) => ok(`${name}: ${n} file(s)`));
  if (!dry) {
    if (exists(t('src/react-app-env.d.ts')))
      fs.rmSync(t('src/react-app-env.d.ts'));
    install('env.d.ts', 'src/env.d.ts');
    // Vitest names snapshots differently, so the old ones can never match
    const stale = fs
      .readdirSync(t('src'), { recursive: true, withFileTypes: true })
      .filter(e => e.isDirectory() && e.name === '__snapshots__')
      .map(e => path.join(e.parentPath, e.name));
    stale.forEach(p => fs.rmSync(p, { recursive: true }));
    if (stale.length)
      ok(
        `removed ${stale.length} Jest snapshot folder(s); regenerate with \`vitest run -u\``,
      );
  }

  /* ---------------------------------------------------------------- */
  /* 6. Install and check                                              */
  /* ---------------------------------------------------------------- */
  if (!dry && !flags.has('--skip-install')) {
    info(`${manager} install (this takes a while)…`);
    fs.rmSync(t('node_modules'), { recursive: true, force: true });
    const installed = installDependencies({
      target,
      pkg,
      nodeVersion: process.versions.node,
      manager,
      save: savePackage,
      warn: msg => warn('package.json', 1, msg),
      info,
    });
    if (!installed) fail(`${manager} install failed; see the output above`);

    // Only format what this script created: reformatting your own files would
    // bury the real changes
    const bin = name => t('node_modules/.bin', name);
    execFileSync(
      bin('prettier'),
      ['--write', '--log-level', 'warn', ...installedFiles],
      { cwd: target, stdio: 'inherit' },
    );

    for (const cmd of report.codemods) {
      info(`running ${cmd}…`);
      try {
        execSync(cmd, { cwd: target, stdio: 'inherit' });
      } catch {
        warn('src/', 1, `codemod failed, run it manually: ${cmd}`);
      }
    }

    try {
      execFileSync(bin('stylelint'), ['src/**/*.{ts,tsx,css}', '--quiet'], {
        cwd: target,
        stdio: 'pipe',
      });
    } catch (e) {
      const found = `${e.stdout}${e.stderr}`.match(/✖/g)?.length;
      if (found > 1)
        warn(
          'src/',
          1,
          `stylelint can now read styled-components and found ${found - 1} CSS problem(s) that were there before: ${run} lint:css`,
        );
    }

    info('checking types…');
    try {
      execFileSync(bin('tsc'), ['--noEmit'], { cwd: target, stdio: 'pipe' });
      ok('no type errors');
    } catch (e) {
      for (const line of `${e.stdout}`.split('\n')) {
        const m = line.match(/^(.+?)\((\d+),\d+\): error (TS\d+: .*)$/);
        if (m) warn(m[1], m[2], m[3]);
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* 7. Report                                                         */
  /* ---------------------------------------------------------------- */
  log(styleText('bold', '\nManual follow-ups'));
  if (!warnings.length) ok('none detected');
  warnings.forEach(({ file, line, msg }) =>
    log(styleText('yellow', ` WARN ${file}:${line}  ${msg}`)),
  );
  const x = manager === 'npm' ? 'npx' : manager;
  log(styleText('bold', '\nVerify'));
  log(
    `  nvm use 24 && ${run} lint && ${x} vitest run -u && ${run} build && ${run} start`,
  );
  log(
    '  review the new snapshots with `git diff`, they were written from scratch',
  );
  log(`  then delete ${BACKUP}/ once everything is green\n`);
}
