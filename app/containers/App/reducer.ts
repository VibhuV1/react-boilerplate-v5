/*
 * AppReducer
 *
 * The reducer takes care of our data. Using actions, we can
 * update our application state. To add a new action,
 * add it to the switch statement in the reducer function
 *
 */

import { produce } from 'immer';
import type { AppAction } from './actions';
import type { AppState } from './types';
import { LOAD_REPOS_SUCCESS, LOAD_REPOS, LOAD_REPOS_ERROR } from './constants';

// The initial state of the App
export const initialState: AppState = {
  loading: false,
  error: false,
  currentUser: false,
  userData: {
    repositories: false,
  },
};

const appReducer = produce((draft: AppState, action: AppAction) => {
  switch (action.type) {
    case LOAD_REPOS:
      draft.loading = true;
      draft.error = false;
      draft.userData.repositories = false;
      break;

    case LOAD_REPOS_SUCCESS:
      draft.userData.repositories = action.repos;
      draft.loading = false;
      draft.currentUser = action.username;
      break;

    case LOAD_REPOS_ERROR:
      draft.error = action.error;
      draft.loading = false;
      break;
  }
}, initialState);

export default appReducer;
