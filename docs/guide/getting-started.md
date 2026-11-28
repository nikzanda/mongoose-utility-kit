# Getting started

mongoose-utility-kit is a set of small, typed helpers for the tasks that keep coming back in a Mongoose codebase:

- getting the id of a reference that may or may not be populated;
- comparing ids;
- finding documents by id;
- turning query results into `Map`s;
- batching lookups with DataLoader.

## Installation

::: code-group

```sh [npm]
npm install mongoose-utility-kit
```

```sh [yarn]
yarn add mongoose-utility-kit
```

```sh [pnpm]
pnpm add mongoose-utility-kit
```

:::

Requirements:

- Node.js 24 or later;
- Mongoose 8 or 9, a peer dependency you install yourself;
- TypeScript 5.0 or later, if you use TypeScript. Versions 5.0 to 7.0 are tested with `skipLibCheck: true`. Without that option, the type declarations of Mongoose and `@types/node` need a newer TypeScript version. The package also works with plain JavaScript.

The package ships ESM and CommonJS builds, each with its type declarations. The DataLoader helpers live in a separate entry point, `mongoose-utility-kit/dataloader`, which needs the `dataloader` package (see [DataLoader](./dataloader)).

## Terms used in these guides

Raw id
: The value stored in `_id` or in a reference that is not populated. Usually an `ObjectId`, sometimes a string or a number.

Reference
: A field that points to another document, such as `comment.user`. MongoDB stores the raw id. After `populate('user')`, Mongoose replaces it with the referenced document. With the type `PopulatedDoc<UserDocument>`, the field can hold either one.

Populated
: Describes a reference that holds the referenced document instead of its id.

Hydrated document
: A document instance created by Mongoose, for example by `new User()` or `User.find()`. It has getters, virtuals and methods such as `save()`.

Lean document
: A plain JavaScript object returned by a `.lean()` query, without any of the document methods.

## Typing your models

The helpers take their types from your models, so give each model its hydrated document type and type references with `PopulatedDoc`. The examples in these guides use four models: `User`, `Comment`, `Project` and `Customer`. Here are the first two:

<<< @/snippets/models.ts#user

<<< @/snippets/models.ts#comment

The second type parameter of `UserModel` adds the query helpers of the `toMap` and `toRecords` plugins, covered in [Query plugins](./query-plugins). The other two models follow the same pattern (see [the full models file](https://github.com/nikzanda/mongoose-utility-kit/blob/main/docs/snippets/models.ts)).

::: tip
Every example on this site is a TypeScript file in the repository. It is type-checked against the library on every change, on both Mongoose 8 and Mongoose 9, so the examples cannot drift from the API.
:::

## A quick tour

Get and compare ids, whether a reference is populated or not:

<<< @/snippets/quick-start.ts#ids

Find documents by id, in order:

<<< @/snippets/quick-start.ts#find

Turn query results into `Map`s:

<<< @/snippets/quick-start.ts#plugins

Batch lookups with DataLoader:

<<< @/snippets/quick-start.ts#dataloader

## Next steps

- [Ids](./ids): get, convert, parse and compare ids.
- [Populated references](./populated-references): check and narrow `PopulatedDoc` fields.
- [Finding documents](./finding-documents): `findByIds()` and the helpers that accept either documents or ids.
- [Query plugins](./query-plugins): `toMap()`, `toRecords()` and `toGroupedMap()`.
- [DataLoader](./dataloader): batched loaders for Mongoose models.
- [API reference](/api/): every export, with its parameters and types.
