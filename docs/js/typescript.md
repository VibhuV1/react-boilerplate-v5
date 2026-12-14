# TypeScript and JavaScript

You can write your app in either language. Both get the same app, tests,
generators and commands.

|                       | TypeScript                           | JavaScript                           |
| --------------------- | ------------------------------------ | ------------------------------------ |
| New project           | `npm run setup -- --ts`              | `npm run setup -- --js`              |
| `npm run generate`    | creates `.ts` and `.tsx` files       | creates `.js` files                  |
| One file in the other | `npm run generate -- --js component` | `npm run generate -- --ts component` |
| Props are checked by  | interfaces                           | PropTypes, through ESLint            |

`npm run setup` asks if you leave the flag out.

## Mixing both

webpack, Vitest, ESLint and the generators handle `.js`, `.ts` and `.tsx` files
next to each other, in every project. TypeScript files can import JavaScript
files and the other way around. `tsc` does not report errors in JavaScript files.

- **From JavaScript to TypeScript**, one file at a time: rename a file to `.ts`,
  or to `.tsx` if it contains JSX, then run `npm run typecheck` and fix what it
  reports.
- **From TypeScript to JavaScript**, the whole app at once: commit your changes
  and run `npm run convert:js`. It stops without changing anything when a file
  uses something that JavaScript does not have, such as an enum.

An app that was upgraded with `npx react-boilerplate-upgrade` stays in the
language it was written in.

## In this documentation

The examples and links use the TypeScript file names. In a JavaScript project,
`index.tsx` is `index.js`, `saga.ts` is `saga.js`, and so on. `types.ts` files
only exist in TypeScript.

The rest of this page is about TypeScript.

## Checking types

[`strict`](https://www.typescriptlang.org/tsconfig/#strict) is turned on. Babel
removes the types when it builds the app, so `npm start` stays fast and does not
stop on a type error. Your editor shows type errors while you work, and these
commands check them:

```Shell
npm run typecheck  # only the types
npm test           # lint, types and tests, as on CI
```

The tooling in `internals/` and `server/` is plain JavaScript.

## The redux state

[`app/types.ts`](../../app/types.ts) describes the state that always exists.
A container that injects its own reducer adds its state from its own `types.ts`:

```TS
export interface HomeState {
  username: string;
}

// This state is missing until the container has been mounted
declare module '../../types' {
  interface RootState {
    home?: HomeState;
  }
}
```

Nothing else has to change when you add or delete a container.
`npm run generate container` writes this file for you.

Because the state is optional, a selector falls back to the initial state:

```TS
const selectHome = (state: RootState) => state.home || initialState;
```

## Actions and reducers

Return actions `as const` and build the action type from the action creators. The
reducer then knows which fields each action has:

```TS
export function changeUsername(username: string) {
  return {
    type: CHANGE_USERNAME,
    username,
  } as const;
}

export type HomeAction = ReturnType<typeof changeUsername>;
```

```TS
const homeReducer = produce((draft: HomeState, action: HomeAction) => {
  switch (action.type) {
    case CHANGE_USERNAME:
      draft.username = action.username;
      break;
  }
}, initialState);
```

## Sagas

TypeScript cannot know what a `yield` returns, so name the type where you use it:

```TS
const username: string = yield select(makeSelectUsername());
const repos: Repo[] = yield call(request, requestURL);
```

## Messages with values

`FormattedMessage` checks the values of a message if you describe them:

```TS
type MessageValues = {
  licenseMessage: NoMessageValues;
  authorMessage: { author: MessageValue };
};

export default defineMessages<MessageValues>({
  // ...
});
```

Leave the type out when no message has values. See
[`Footer/messages.ts`](../../app/components/Footer/messages.ts) for a complete
example.

## Images and other files

[`internals/typescript/env.d.ts`](../../internals/typescript/env.d.ts) lists the
file types you can import. Add a line there when you teach webpack a new one.
