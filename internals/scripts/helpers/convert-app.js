const fs = require('fs');
const path = require('path');
const { toJavaScript, toJavaScriptPath } = require('./to-javascript');

const ROOT = path.join(__dirname, '../../..');

/**
 * Turn the app, and the starting point that `npm run clean` uses, into
 * JavaScript. Nothing is written if one of the files cannot be converted.
 * @returns {Promise<number>} The number of converted files
 */
async function convertAppToJavaScript() {
  const files = ['app', 'internals/templates']
    .map(folder => path.join(ROOT, folder))
    .filter(folder => fs.existsSync(folder))
    .flatMap(folder =>
      fs
        .readdirSync(folder, { recursive: true })
        .map(file => path.join(folder, file)),
    );
  const sources = files.filter(file => /\.tsx?$/.test(file));
  const snapshots = files.filter(file => /\.tsx?\.snap$/.test(file));

  const converted = [];
  for (const file of sources) {
    const target = toJavaScriptPath(file);
    if (fs.existsSync(target))
      throw new Error(`${path.relative(ROOT, target)} exists already`);
    const code = file.endsWith('.d.ts')
      ? ''
      : await toJavaScript(fs.readFileSync(file, 'utf8'), file);
    converted.push({ file, target, code });
  }

  for (const { file, target, code } of converted) {
    // A file with nothing but types has no JavaScript version
    if (code) fs.writeFileSync(target, code);
    fs.unlinkSync(file);
  }
  for (const file of snapshots) fs.renameSync(file, toJavaScriptPath(file));

  return converted.length;
}

module.exports = convertAppToJavaScript;
