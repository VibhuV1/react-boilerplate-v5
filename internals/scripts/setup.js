#!/usr/bin/env node

const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const readline = require('readline');
const { compareVersions } = require('compare-versions');
const { styleText } = require('node:util');

const animateProgress = require('./helpers/progress');
const addCheckMark = require('./helpers/checkmark');
const addXMark = require('./helpers/xmark');
const { NAMES, languageFlag, projectLanguage } = require('./helpers/language');
const {
  requiredNpmVersion,
  requiredNodeVersion,
} = require('./helpers/get-required-node-npm-versions');
const {
  initGitRepository,
  addToGitRepository,
  commitToGitRepository,
  hasGitRepository,
  checkIfRepositoryIsAClone,
  removeGitRepository,
} = require('./helpers/git-utils');

process.stdout.write('\n');
let interval = -1;
let terminal;

/**
 * Deletes a file in the current directory
 * @param {string} file
 * @returns {Promise<any>}
 */
function deleteFileInCurrentDir(file) {
  return new Promise((resolve, reject) => {
    fs.unlink(path.join(__dirname, file), err => reject(new Error(err)));
    resolve();
  });
}

/**
 * Ask a question
 * @param {string} question
 * @returns {Promise<string|undefined>} The answer, or undefined if there is no
 * terminal to answer on (CI, piped input that already ended)
 */
function ask(question) {
  if (!terminal) {
    terminal = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    // Keeps the lines that arrive before the next question is asked
    terminal.lines = terminal[Symbol.asyncIterator]();
  }
  process.stdout.write(question);
  return terminal.lines.next().then(({ value }) => value?.trim().toLowerCase());
}

/**
 * Ask user if he wants to start with a new repository
 * @returns {Promise<boolean>}
 */
async function askUserIfWeShouldRemoveRepo() {
  const answer = await ask(
    '\nDo you want to delete the current git repository and create a new one? [Y/n] ',
  );
  if (answer === undefined) {
    process.stdout.write('\nNo answer received, keeping the repository.\n');
    return false;
  }
  return (answer || 'y') === 'y';
}

/**
 * Find out which language the app should be written in
 * @returns {Promise<'js'|'ts'>}
 */
async function chooseLanguage() {
  // Converted already
  if (projectLanguage() === 'js') return 'js';

  const { language } = languageFlag(process.argv.slice(2));
  if (language) return language;

  for (;;) {
    const answer = await ask(
      '\nDo you want to write your app in TypeScript or JavaScript? [ts/js] ',
    );
    if (answer === undefined) {
      process.stdout.write(
        '\nNo answer received, using TypeScript. Use `npm run setup -- --js` for JavaScript.\n',
      );
      return 'ts';
    }
    if (/^(ts|typescript)$/.test(answer)) return 'ts';
    if (/^(js|javascript)$/.test(answer)) return 'js';
    process.stdout.write('Please type ts or js.');
  }
}

/**
 * Checks if we are under Git version control.
 * If we are and this a clone of our repository the user is given a choice to
 * either keep it or start with a new repository.
 * @returns {Promise<boolean>}
 */
async function cleanCurrentRepository() {
  const hasGitRepo = await hasGitRepository().catch(reason =>
    reportError(reason),
  );

  // We are not under Git version control. So, do nothing
  if (hasGitRepo === false) {
    return false;
  }

  const isClone = await checkIfRepositoryIsAClone().catch(reason =>
    reportError(reason),
  );

  // Not our clone so do nothing
  if (isClone === false) {
    return false;
  }

  const answer = await askUserIfWeShouldRemoveRepo();

  if (answer === true) {
    process.stdout.write('Removing current repository');
    await removeGitRepository().catch(reason => reportError(reason));
    addCheckMark();
  }

  return answer;
}

/**
 * Check Node.js version
 * @param {!number} minimalNodeVersion
 * @returns {Promise<any>}
 */
function checkNodeVersion(minimalNodeVersion) {
  return new Promise((resolve, reject) => {
    exec('node --version', (err, stdout) => {
      const nodeVersion = stdout.trim();
      if (err) {
        reject(new Error(err));
      } else if (compareVersions(nodeVersion, minimalNodeVersion) === -1) {
        reject(
          new Error(
            `You need Node v${minimalNodeVersion} or above but you have v${nodeVersion}`,
          ),
        );
      }

      resolve('Node version OK');
    });
  });
}

/**
 * Check NPM version
 * @param {!number} minimalNpmVersion
 * @returns {Promise<any>}
 */
function checkNpmVersion(minimalNpmVersion) {
  return new Promise((resolve, reject) => {
    exec('npm --version', (err, stdout) => {
      const npmVersion = stdout.trim();
      if (err) {
        reject(new Error(err));
      } else if (compareVersions(npmVersion, minimalNpmVersion) === -1) {
        reject(
          new Error(
            `You need NPM v${minimalNpmVersion} or above but you have v${npmVersion}`,
          ),
        );
      }

      resolve('NPM version OK');
    });
  });
}

/**
 * Install all packages
 * @returns {Promise<any>}
 */
function installPackages() {
  return new Promise((resolve, reject) => {
    process.stdout.write(
      '\nInstalling dependencies... (This might take a while)',
    );

    setTimeout(() => {
      readline.cursorTo(process.stdout, 0);
      interval = animateProgress('Installing dependencies');
    }, 500);

    exec('npm install', err => {
      if (err) {
        reject(new Error(err));
      }

      clearInterval(interval);
      addCheckMark();
      resolve('Packages installed');
    });
  });
}

/**
 * Report the the given error and exits the setup
 * @param {string} error
 */
function reportError(error) {
  clearInterval(interval);

  if (error) {
    process.stdout.write('\n\n');
    addXMark(() => process.stderr.write(styleText('red', ` ${error}\n`)));
    process.exit(1);
  }
}

/**
 * End the setup process
 * @param {'js'|'ts'} language
 */
function endProcess(language) {
  clearInterval(interval);
  process.stdout.write(
    styleText('blue', `\n\nDone! Your app is written in ${NAMES[language]}.\n`),
  );
  process.exit(0);
}

/**
 * Run
 */
(async () => {
  const language = await chooseLanguage().catch(reason =>
    reportError(reason.message),
  );
  const repoRemoved = await cleanCurrentRepository();
  terminal?.close();

  await checkNodeVersion(requiredNodeVersion).catch(reason =>
    reportError(reason),
  );

  await checkNpmVersion(requiredNpmVersion).catch(reason =>
    reportError(reason),
  );

  await installPackages().catch(reason => reportError(reason));

  if (language === 'js' && projectLanguage() === 'ts') {
    process.stdout.write('\nConverting the app to JavaScript');
    // Needs the packages that were just installed
    await require('./helpers/convert-app')().catch(reason =>
      reportError(reason.message),
    );
    addCheckMark();
  }

  await deleteFileInCurrentDir('setup.js').catch(reason => reportError(reason));
  // Only checks this repository itself
  await deleteFileInCurrentDir('../../.github/workflows/javascript.yml').catch(
    reason => reportError(reason),
  );

  if (repoRemoved) {
    process.stdout.write('\n');
    interval = animateProgress('Initialising new repository');
    process.stdout.write('Initialising new repository');

    try {
      await initGitRepository();
      await addToGitRepository();
      await commitToGitRepository();
    } catch (err) {
      reportError(err);
    }

    addCheckMark();
    clearInterval(interval);
  }

  endProcess(language);
})();
