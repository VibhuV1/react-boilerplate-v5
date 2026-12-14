/*
 * HomeReducer
 *
 * The reducer takes care of our data. Using actions, we can
 * update our application state. To add a new action,
 * add it to the switch statement in the reducer function
 *
 */

import { produce } from 'immer';
import type { HomeAction } from './actions';
import type { HomeState } from './types';
import { CHANGE_USERNAME } from './constants';

// The initial state of the App
export const initialState: HomeState = {
  username: '',
};

const homeReducer = produce((draft: HomeState, action: HomeAction) => {
  switch (action.type) {
    case CHANGE_USERNAME:
      // Delete prefixed '@' from the github username
      draft.username = action.username.replace(/@/gi, '');
      break;
  }
}, initialState);

export default homeReducer;
