/**
 * generator/index.js
 *
 * Exports the generators so plop knows them
 */

const fs = require('fs');
const path = require('path');
const prettier = require('prettier');
const componentGenerator = require('./component/index.js');
const containerGenerator = require('./container/index.js');
const languageGenerator = require('./language/index.js');
const {
  toJavaScript,
  toJavaScriptPath,
} = require('../scripts/helpers/to-javascript');
const { generatorLanguage } = require('../scripts/helpers/language');

const ROOT = path.join(__dirname, '../..');

/**
 * Every generated backup file gets this extension
 * @type {string}
 */
const BACKUPFILE_EXTENSION = 'rbgen';

module.exports = plop => {
  plop.setGenerator('component', componentGenerator);
  plop.setGenerator('container', containerGenerator);
  plop.setGenerator('language', languageGenerator);
  plop.addHelper('curly', (object, open) => (open ? '{' : '}'));
  // Create a source file in the language of this project. The templates are
  // written in TypeScript; JavaScript is the same code without the types.
  plop.setActionType('create', async (answers, config) => {
    const language = generatorLanguage();
    const file = path.resolve(
      __dirname,
      plop.renderString(config.path, answers),
    );
    const source = plop.renderString(
      fs.readFileSync(path.join(__dirname, config.templateFile), 'utf8'),
      { ...answers, javascript: language === 'js' },
    );

    const target = language === 'js' ? toJavaScriptPath(file) : file;
    const code =
      language === 'js'
        ? await toJavaScript(source, file)
        : await prettier.format(source, {
            ...(await prettier.resolveConfig(file)),
            filepath: file,
          });
    const name = path.relative(ROOT, target);
    if (fs.existsSync(target)) throw new Error(`${name} exists already`);

    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, code);
    return name;
  });
  plop.setActionType('backup', (answers, config) => {
    fs.copyFileSync(
      path.join(__dirname, config.path, config.file),
      path.join(
        __dirname,
        config.path,
        `${config.file}.${BACKUPFILE_EXTENSION}`,
      ),
    );
    return path.join(
      __dirname,
      config.path,
      `${config.file}.${BACKUPFILE_EXTENSION}`,
    );
  });
};

module.exports.BACKUPFILE_EXTENSION = BACKUPFILE_EXTENSION;
