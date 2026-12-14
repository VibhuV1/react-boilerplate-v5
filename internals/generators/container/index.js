/**
 * Container Generator
 */

const fs = require('fs');
const path = require('path');
const componentExists = require('../utils/componentExists');
const { generatorLanguage } = require('../../scripts/helpers/language');

module.exports = {
  description: 'Add a container component',
  prompts: [
    {
      type: 'input',
      name: 'name',
      message: 'What should it be called?',
      default: 'Form',
      validate: value => {
        if (/.+/.test(value)) {
          return componentExists(value)
            ? 'A component or container with this name already exists'
            : true;
        }

        return 'The name is required';
      },
    },
    {
      type: 'confirm',
      name: 'memo',
      default: false,
      message: 'Do you want to wrap your component in React.memo?',
    },
    {
      type: 'confirm',
      name: 'wantHeaders',
      default: false,
      message: 'Do you want headers?',
    },
    {
      type: 'confirm',
      name: 'wantActionsAndReducer',
      default: true,
      message:
        'Do you want an actions/constants/selectors/reducer tuple for this container?',
    },
    {
      type: 'confirm',
      name: 'wantSaga',
      default: true,
      message: 'Do you want sagas for asynchronous flows? (e.g. fetching data)',
    },
    {
      type: 'confirm',
      name: 'wantMessages',
      default: true,
      message: 'Do you want i18n messages (i.e. will this component use text)?',
    },
    {
      type: 'confirm',
      name: 'wantLoadable',
      default: true,
      message: 'Do you want to load resources asynchronously?',
    },
  ],
  actions: data => {
    // Generate index.tsx and index.test.tsx, or their .js versions
    const actions = [
      {
        type: 'create',
        path: '../../app/containers/{{properCase name}}/index.tsx',
        templateFile: './container/index.tsx.hbs',
        abortOnFail: true,
      },
      {
        type: 'create',
        path: '../../app/containers/{{properCase name}}/tests/index.test.tsx',
        templateFile: './container/test.tsx.hbs',
        abortOnFail: true,
      },
    ];

    // If component wants messages
    if (data.wantMessages) {
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/messages.ts',
        templateFile: './container/messages.ts.hbs',
        abortOnFail: true,
      });
    }

    // If they want actions and a reducer, generate actions.ts, constants.ts,
    // types.ts, reducer.ts and the corresponding tests for actions and the reducer
    if (data.wantActionsAndReducer) {
      // Actions
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/actions.ts',
        templateFile: './container/actions.ts.hbs',
        abortOnFail: true,
      });
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/tests/actions.test.ts',
        templateFile: './container/actions.test.ts.hbs',
        abortOnFail: true,
      });

      // Constants
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/constants.ts',
        templateFile: './container/constants.ts.hbs',
        abortOnFail: true,
      });

      if (generatorLanguage() === 'ts') {
        // Types
        actions.push({
          type: 'create',
          path: '../../app/containers/{{properCase name}}/types.ts',
          templateFile: './container/types.ts.hbs',
        });
        // The root state that types.ts adds to. A JavaScript project gets it
        // with its first TypeScript container
        actions.push({
          type: 'create',
          path: '../../app/types.ts',
          templateFile: './container/root-state.ts.hbs',
          skip: () =>
            fs.existsSync(path.join(__dirname, '../../../app/types.ts')) &&
            'app/types.ts exists already',
        });
      }

      // Selectors
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/selectors.ts',
        templateFile: './container/selectors.ts.hbs',
        abortOnFail: true,
      });
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/tests/selectors.test.ts',
        templateFile: './container/selectors.test.ts.hbs',
        abortOnFail: true,
      });

      // Reducer
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/reducer.ts',
        templateFile: './container/reducer.ts.hbs',
        abortOnFail: true,
      });
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/tests/reducer.test.ts',
        templateFile: './container/reducer.test.ts.hbs',
        abortOnFail: true,
      });
    }

    // Sagas
    if (data.wantSaga) {
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/saga.ts',
        templateFile: './container/saga.ts.hbs',
        abortOnFail: true,
      });
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/tests/saga.test.ts',
        templateFile: './container/saga.test.ts.hbs',
        abortOnFail: true,
      });
    }

    if (data.wantLoadable) {
      actions.push({
        type: 'create',
        path: '../../app/containers/{{properCase name}}/Loadable.ts',
        templateFile: './component/loadable.ts.hbs',
        abortOnFail: true,
      });
    }

    return actions;
  },
};
