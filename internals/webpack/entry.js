const fs = require('fs');
const path = require('path');

/** The app starts at app/app.tsx, or app/app.js in JavaScript projects. */
module.exports = ['app/app.tsx', 'app/app.js']
  .map(file => path.join(process.cwd(), file))
  .find(file => fs.existsSync(file));
