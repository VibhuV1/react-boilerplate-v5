export interface HomeState {
  username: string;
}

// This state is missing until the container has been mounted
declare module '../../types' {
  interface RootState {
    home?: HomeState;
  }
}
