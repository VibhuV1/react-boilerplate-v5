/**
 * `npm run convert:js`: turn a TypeScript project into a JavaScript project.
 * `npm run setup -- --js` does the same for a new project.
 */
const { execSync } = require('child_process');
const addCheckMark = require('./helpers/checkmark');
const { projectLanguage } = require('./helpers/language');
const convertAppToJavaScript = require('./helpers/convert-app');

const git = command => {
  try {
    return execSync(`git ${command}`, { stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return ''; // not a Git repository
  }
};

(async () => {
  if (projectLanguage() === 'js') {
    console.log('This project is written in JavaScript already.');
    return;
  }
  if (String(git('status --porcelain -- app internals/templates')).trim()) {
    console.error(
      'Please commit your changes in app/ first, so that you can compare or undo the conversion.',
    );
    process.exitCode = 1;
    return;
  }
  process.stdout.write('Converting the app to JavaScript');
  const count = await convertAppToJavaScript();
  addCheckMark(() => console.log(` ${count} files`));
  console.log('Run `npm test` to check the result.');
})().catch(error => {
  console.error(`\n${error.message}`);
  process.exitCode = 1;
});
