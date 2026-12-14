/**
 * componentExists
 *
 * Check whether the given component exist in either the components or containers directory
 */

const fs = require('fs');
const path = require('path');
// Git does not keep empty folders, so either one can be missing
const components = ['components', 'containers']
  .map(folder => path.join(__dirname, '../../../app', folder))
  .filter(folder => fs.existsSync(folder))
  .flatMap(folder => fs.readdirSync(folder));

function componentExists(comp) {
  return components.indexOf(comp) >= 0;
}

module.exports = componentExists;
