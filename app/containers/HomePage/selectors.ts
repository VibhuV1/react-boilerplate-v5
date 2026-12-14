/**
 * Homepage selectors
 */

import { createSelector } from 'reselect';
import type { RootState } from '../../types';
import { initialState } from './reducer';

const selectHome = (state: RootState) => state.home || initialState;

const makeSelectUsername = () =>
  createSelector(selectHome, homeState => homeState.username);

export { selectHome, makeSelectUsername };
