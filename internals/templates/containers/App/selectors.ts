import { createSelector } from 'reselect';
import type { RootState } from '../../types';

const selectRouter = (state: RootState) => state.router;

const makeSelectLocation = () =>
  createSelector(selectRouter, routerState => routerState.location);

export { makeSelectLocation };
