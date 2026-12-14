/**
 * `npm run generate`: starts plop in the language of this project, or in the one
 * you ask for with `-- --js` or `-- --ts`.
 */
const path = require('path');
const { spawnSync } = require('child_process');
const { languageFlag, projectLanguage } = require('./helpers/language');

let flag;
try {
  flag = languageFlag(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const plop = path.join(
  path.dirname(require.resolve('plop/package.json')),
  'bin/plop.js',
);
const { status } = spawnSync(
  process.execPath,
  [plop, '--plopfile', 'internals/generators/index.js', ...flag.rest],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      GENERATOR_LANGUAGE: flag.language || projectLanguage(),
    },
  },
);
process.exit(status ?? 1);
