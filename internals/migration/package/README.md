# react-boilerplate-upgrade

Upgrade an app built on [react-boilerplate](https://github.com/react-boilerplate/react-boilerplate)
(v3 or v4) or on `react-boilerplate-cra-template` to React 19, Node 24 and current tooling.

```bash
cd your-app
npx react-boilerplate-upgrade --dry-run   # see what would change
npx react-boilerplate-upgrade             # do it
```

Needs Node 24.15 or newer and a clean git working tree. Your originals are copied to
`.v5-migration-backup/` first.

| Your app                        | What you get                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------- |
| react-boilerplate v3, v4, `dev` | webpack 5, Babel 8, Vitest, ESLint 10, Redux Toolkit store, react-router 7                        |
| react-boilerplate-cra-template  | Vite 8, Vitest, TypeScript 6, ESLint 10, Redux Toolkit 2; your structure and package manager stay |

On a fresh copy of react-boilerplate v4.0.0 it takes 83 seconds. `npm audit` goes from 239
vulnerabilities to 0, and the app builds on Node 24 again.

Your own dependencies are moved to the newest versions that fit together, and everything the tool
could not convert is listed with file and line.

## Good to know

- Tests written with enzyme and state built on Immutable.js (v3 apps) have to be rewritten by hand.
- Heavily customised webpack or server files are replaced. Move your changes over from the backup.
- It has only been tested on macOS so far. Reports from Windows and Linux are very welcome.

Starting a new project instead? Use
[react-boilerplate-v5](https://github.com/VibhuV1/react-boilerplate-v5), in TypeScript or JavaScript.

[Full guide](https://github.com/VibhuV1/react-boilerplate-v5/blob/master/docs/general/migrating-to-v5.md) ·
[Report a problem](https://github.com/VibhuV1/react-boilerplate-v5/issues)

Independent continuation of react-boilerplate, MIT licensed.
