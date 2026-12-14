import { produce } from 'immer';

import type { AppState } from '../types';
import appReducer from '../reducer';
import { loadRepos, reposLoaded, repoLoadingError } from '../actions';

describe('appReducer', () => {
  let state: AppState;
  beforeEach(() => {
    state = {
      loading: false,
      error: false,
      currentUser: false,
      userData: {
        repositories: false,
      },
    };
  });

  it('should return the initial state', () => {
    const expectedResult = state;
    expect(appReducer(undefined, {} as never)).toEqual(expectedResult);
  });

  it('should handle the loadRepos action correctly', () => {
    const expectedResult = produce(state, (draft: AppState) => {
      draft.loading = true;
      draft.error = false;
      draft.userData.repositories = false;
    });

    expect(appReducer(state, loadRepos())).toEqual(expectedResult);
  });

  it('should handle the reposLoaded action correctly', () => {
    const fixture = [
      {
        name: 'My Repo',
      },
    ];
    const username = 'test';
    const expectedResult = produce(state, (draft: AppState) => {
      draft.userData.repositories = fixture as never;
      draft.loading = false;
      draft.currentUser = username;
    });

    expect(appReducer(state, reposLoaded(fixture as never, username))).toEqual(
      expectedResult,
    );
  });

  it('should handle the repoLoadingError action correctly', () => {
    const fixture = {
      msg: 'Not found',
    };
    const expectedResult = produce(state, (draft: AppState) => {
      draft.error = fixture as never;
      draft.loading = false;
    });

    expect(appReducer(state, repoLoadingError(fixture as never))).toEqual(
      expectedResult,
    );
  });
});
