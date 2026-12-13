#!/usr/bin/env node
/* eslint-disable */
// Written in ES5 on purpose: people run this on the old Node.js version their
// app still needs, and should get an explanation instead of a syntax error.
var path = require('path');
var pkg = require('./package.json');
var args = process.argv.slice(2);

function has(a, b) {
  return args.indexOf(a) !== -1 || args.indexOf(b) !== -1;
}

if (has('--version', '-v')) {
  console.log(pkg.version);
  process.exit(0);
}
if (has('--help', '-h')) {
  console.log(
    [
      '',
      '  Upgrade an app built on react-boilerplate (v3, v4) or',
      '  react-boilerplate-cra-template to current React, Node and tooling.',
      '',
      '  Usage',
      '    npx react-boilerplate-upgrade [folder] [options]     (default: this folder)',
      '',
      '  Options',
      '    --dry-run        show what would change, touch nothing',
      '    --allow-dirty    run even with uncommitted changes',
      '    --skip-install   do not install dependencies afterwards',
      '',
      '  Your originals are copied to .v5-migration-backup/ first.',
      '  Guide: ' + pkg.homepage,
      '',
    ].join('\n'),
  );
  process.exit(0);
}

var need = pkg.engines.node.match(/\d+/g).map(Number);
var have = process.versions.node.split('.').map(Number);
if (have[0] < need[0] || (have[0] === need[0] && have[1] < need[1])) {
  console.error(
    '\n  This needs Node.js ' +
      pkg.engines.node +
      ', you are running v' +
      process.versions.node +
      '.\n\n  With nvm:   nvm install ' +
      need[0] +
      ' && nvm use ' +
      need[0] +
      '\n',
  );
  process.exit(1);
}

var folder = args.filter(function (a) {
  return a.charAt(0) !== '-';
})[0];
if (!folder) process.argv.push(process.cwd());

var script = path.join(
  __dirname,
  'boilerplate/internals/migration/migrate-to-v5.mjs',
);
// hidden from old parsers, which do not know import()
new Function('url', 'return import(url)')(
  require('url').pathToFileURL(script).href,
).catch(function (error) {
  console.error(error);
  process.exit(1);
});
