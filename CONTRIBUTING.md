# Contributing

## Setup

The repository uses the latest Node.js 24 (see `.nvmrc`) and Yarn 1:

```sh
nvm use
yarn install
```

## Scripts

```sh
yarn build        # ESM + CommonJS bundles and declarations, built with tsdown
yarn test         # runtime tests (Jest + mongodb-memory-server)
yarn typecheck    # type checking with TypeScript 7 and 6, including the type tests and the docs examples
yarn lint         # ESLint, fixing what it can
yarn ci           # build, attw, lint, typecheck, test

yarn docs:dev     # documentation site with hot reload
yarn docs:build   # static site in docs/.vitepress/dist
yarn docs:preview # serves the built site
```

The CI runs `yarn ci` on Node.js 24 and 26, with Mongoose 8 and 9. To try Mongoose 8 locally, use `yarn add --dev mongoose@8`, and don't commit the change.

## Tests

- Runtime tests are in `tests/*.test.ts`. They use [`mongodb-memory-server`](https://github.com/typegoose/mongodb-memory-server), so they need no MongoDB installation.
- Type tests are in `tests/types/*.test-d.ts`. They use [`expect-type`](https://github.com/mmkal/expect-type), and only `yarn typecheck` checks them: Jest does not run them.

`yarn test` runs Jest with `--experimental-vm-modules`. The MongoDB driver used by Mongoose 9 loads `os` with a dynamic `import()`. In Jest's default CommonJS environment that import fails, and the connection fails with `Missing required sub-document 'driver' in the client metadata document`.

## TypeScript 6 and 7

TypeScript 7 and 6 are installed side by side, as [recommended](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) while tools adopt TypeScript 7:

- `@typescript/native` is TypeScript 7. Its native `tsc` runs the main type check.
- `typescript` is `@typescript/typescript6`, the TypeScript 6 compiler API. Its compiler is `tsc6`. The tools that do not support TypeScript 7 yet use it: ts-jest, typescript-eslint, TypeDoc and tsdown's declaration build.

## Linting

Linting uses ESLint 10 with the rules of `eslint-config-airbnb-base`, ported to the flat config in `eslint/airbnb-base.js`. The formatting rules come from `@stylistic/eslint-plugin` and the import rules from `eslint-plugin-import-x`. The project's own preferences are in `eslint.config.js`.

## Documentation

The site at [nikzanda.github.io/mongoose-utility-kit](https://nikzanda.github.io/mongoose-utility-kit/) is built with [VitePress](https://vitepress.dev). The workflow `.github/workflows/docs.yml` deploys it to GitHub Pages on every push to `main`.

- `docs/guide/*.md`: the guides.
- `docs/snippets/*.ts`: the examples of the guides. The pages include them by region, with `<<< @/snippets/file.ts#region`. They import the package by its name, which `tsconfig.json` maps to `src`. `yarn typecheck` checks them, so an example that no longer compiles fails the CI.
- `docs/api`: the API reference, generated from the JSDoc comments by [TypeDoc](https://typedoc.org) (`yarn docs:api`) and not committed. Give each new export of the main entry point a `@category` tag (`Ids`, `Populated references`, `Finding documents`, `Query plugins` or `Types`), or it ends up under "Other". TypeDoc treats warnings as errors, so a broken `{@link}` or a type that an export uses but the package does not export stops the build.

## Releasing

The repository uses [Changesets](https://github.com/changesets/changesets). Add a changeset for each change that affects the users of the package:

```sh
yarn changeset
```

`yarn local-release` updates the version and the changelog from the changesets, then publishes the package. `prepublishOnly` runs `yarn ci` first.
