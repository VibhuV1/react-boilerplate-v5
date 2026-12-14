import { produce } from 'immer';

import type { HomeState } from '../types';
import homeReducer from '../reducer';
import { changeUsername } from '../actions';

describe('homeReducer', () => {
  let state: HomeState;
  beforeEach(() => {
    state = {
      username: '',
    };
  });

  it('should return the initial state', () => {
    const expectedResult = state;
    expect(homeReducer(undefined, {} as never)).toEqual(expectedResult);
  });

  it('should handle the changeUsername action correctly', () => {
    const fixture = 'mxstbr';
    const expectedResult = produce(state, (draft: HomeState) => {
      draft.username = fixture;
    });

    expect(homeReducer(state, changeUsername(fixture))).toEqual(expectedResult);
  });
});
