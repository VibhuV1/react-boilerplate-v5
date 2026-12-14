/**
 * Assemble the `react-boilerplate-upgrade` npm package in build-upgrade/.
 *
 *   node internals/migration/build-package.mjs
 *   npm publish ./build-upgrade
 *
 * The upgrade copies this boilerplate's toolchain into the target app, so the
 * package carries the tracked files of this repository with it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const OUT = path.join(ROOT, 'build-upgrade');
const SOURCE = path.join(import.meta.dirname, 'package');
const root = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'),
);

fs.rmSync(OUT, { recursive: true, force: true });

const SKIP =
  /^(docs\/|app\/images\/|internals\/migration\/(package\/|build-package)|package-lock\.json|README\.md|Changelog\.md|CONTRIBUTING\.md|CODE_OF_CONDUCT\.md|\.all-contributorsrc|\.github\/(?!workflows\/))/;
const files = execFileSync(
  'git',
  ['ls-files', '--cached', '--others', '--exclude-standard'],
  { cwd: ROOT, encoding: 'utf8' },
)
  .split('\n')
  .filter(f => f && !SKIP.test(f) && fs.existsSync(path.join(ROOT, f)));
for (const file of files) {
  // npm never packs these names; the upgrade script knows the aliases
  const to = file.replace(/(^|\/)\.(npmrc|gitignore)$/, '$1_$2');
  fs.cpSync(path.join(ROOT, file), path.join(OUT, 'boilerplate', to));
}
for (const file of ['bin.cjs', 'README.md'])
  fs.cpSync(path.join(SOURCE, file), path.join(OUT, file));
fs.cpSync(path.join(ROOT, 'LICENSE.md'), path.join(OUT, 'LICENSE.md'));

const { semver, typescript } = root.devDependencies;
fs.writeFileSync(
  path.join(OUT, 'package.json'),
  `${JSON.stringify(
    {
      name: 'react-boilerplate-upgrade',
      version: root.version,
      description:
        'Upgrade react-boilerplate and react-boilerplate-cra-template apps to React 19, Node 24 and current tooling',
      keywords: [
        'react-boilerplate',
        'react-boilerplate-cra-template',
        'create-react-app',
        'cra',
        'upgrade',
        'migration',
        'codemod',
        'react-19',
        'vite',
        'redux-toolkit',
      ],
      homepage:
        'https://github.com/VibhuV1/react-boilerplate-v5/blob/master/docs/general/migrating-to-v5.md',
      bugs: 'https://github.com/VibhuV1/react-boilerplate-v5/issues',
      repository: root.repository,
      license: root.license,
      type: 'module',
      bin: { 'react-boilerplate-upgrade': 'bin.cjs' },
      files: ['bin.cjs', 'boilerplate'],
      engines: root.engines,
      dependencies: { semver, typescript },
    },
    null,
    2,
  )}\n`,
);
console.log(`build-upgrade/: ${files.length} files, version ${root.version}`);
