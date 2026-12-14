const fs = require('fs');
const path = require('path');

const NAMES = { js: 'JavaScript', ts: 'TypeScript' };

/**
 * The language of this project, from the file the app starts with
 * @returns {'js'|'ts'}
 */
const projectLanguage = () =>
  fs.existsSync(path.join(__dirname, '../../../app/app.tsx')) ? 'ts' : 'js';

/**
 * The language to generate: from the `--js` or `--ts` flag, see generate.js
 * @returns {'js'|'ts'}
 */
const generatorLanguage = () =>
  process.env.GENERATOR_LANGUAGE || projectLanguage();

/**
 * Read `--js` or `--ts` from the command line.
 *
 * npm keeps flags for itself unless they come after `--`, and only tells us
 * about them in the environment: `npm run generate --ts` works as well as
 * `npm run generate -- --ts`.
 * @param {string[]} args
 * @returns {{ language?: 'js'|'ts', rest: string[] }} `rest`: other arguments
 */
function languageFlag(args) {
  const flags = {
    js: ['--js', '--javascript'],
    ts: ['--ts', '--typescript'],
  };
  const isSet = language =>
    args.some(arg => flags[language].includes(arg)) ||
    flags[language].some(
      flag => process.env[`npm_config_${flag.slice(2)}`] === 'true',
    );
  if (isSet('js') && isSet('ts'))
    throw new Error('Choose either --js or --ts, not both');

  return {
    language: Object.keys(flags).find(isSet),
    rest: args.filter(arg => !Object.values(flags).flat().includes(arg)),
  };
}

module.exports = {
  NAMES,
  projectLanguage,
  generatorLanguage,
  languageFlag,
};
