# mongoose-utility-kit

[![npm](https://img.shields.io/npm/v/mongoose-utility-kit)](https://www.npmjs.com/package/mongoose-utility-kit)
[![CI](https://github.com/nikzanda/mongoose-utility-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/nikzanda/mongoose-utility-kit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/npm/l/mongoose-utility-kit)](LICENSE)

Type-safe helpers and query plugins for [Mongoose](https://mongoosejs.com). It does five things:

- read and compare ids;
- handle populated references;
- find documents by id;
- turn query results into `Map`s;
- batch lookups with DataLoader.

**📖 Documentation: [nikzanda.github.io/mongoose-utility-kit](https://nikzanda.github.io/mongoose-utility-kit/)**

## Installation

```sh
npm install mongoose-utility-kit
```

You need Node.js 24 or later and Mongoose 8 or 9. To use the DataLoader helpers, also install [`dataloader`](https://www.npmjs.com/package/dataloader).

## Quick start

```ts
import {
  areIdsEqual,
  findByIds,
  getPopulatedDocumentId,
  isPopulated,
} from 'mongoose-utility-kit';
import { createByIdLoader, loadPopulated } from 'mongoose-utility-kit/dataloader';

const comment = await Comment.findById(commentId).orFail();

getPopulatedDocumentId(comment.user); // the user's id as a string, populated or not
areIdsEqual(comment.user, userIds[0]); // compares ids, documents and references

if (isPopulated(comment.user, User)) {
  console.log(comment.user.name); // here comment.user is a UserDocument
}

// The users in the order of userIds: throws if one of them does not exist
const users = await findByIds(User, userIds);

// With the toMap plugin
const usersByEmail = await User.find().toMap('email'); // Map<string, UserDocument>

const customersByProject = await Customer.find({ projects: { $in: projectIds } })
  .toGroupedMap('projects', { keys: projectIds }); // Map<string, CustomerDocument[]>

// The populated user, or one query for all the users loaded in the same tick
const userLoader = createByIdLoader(User);
const author = await loadPopulated(comment.user, userLoader);
```

The [getting started guide](https://nikzanda.github.io/mongoose-utility-kit/guide/getting-started) shows how to type the models used here.

## What's inside

| Area | Exports |
| --- | --- |
| [Ids](https://nikzanda.github.io/mongoose-utility-kit/guide/ids) | `getPopulatedDocumentId`, `getPopulatedObjectId`, `toObjectId`, `toObjectIds`, `parseObjectId`, `areIdsEqual`, `toIdSet`, `includesId`, `findItemById` |
| [Populated references](https://nikzanda.github.io/mongoose-utility-kit/guide/populated-references) | `isPopulated`, `ensurePopulated` |
| [Finding documents](https://nikzanda.github.io/mongoose-utility-kit/guide/finding-documents) | `findByIds`, `findOrReturnInstance`, `findOrReturnManyInstances`, `DocumentsNotFoundError` |
| [Query plugins](https://nikzanda.github.io/mongoose-utility-kit/guide/query-plugins) | `toMap` (`toMap()`, `toGroupedMap()`), `toRecords` (`toRecords()`) |
| [DataLoader](https://nikzanda.github.io/mongoose-utility-kit/guide/dataloader) | `createByIdLoader`, `createByFieldLoader`, `createManyByFieldLoader`, `loadPopulated`, from `mongoose-utility-kit/dataloader` |
| [Types](https://nikzanda.github.io/mongoose-utility-kit/api/) | `HydratedDocOf`, `RawDocOf`, `AnyModel`, `IdLike` |

The [API reference](https://nikzanda.github.io/mongoose-utility-kit/api/) documents every export. Upgrading from 0.4? Read the [migration guide](https://nikzanda.github.io/mongoose-utility-kit/guide/migration-0.5).

## Compatibility

- Mongoose 8 and 9.
- Node.js 24 or later.
- TypeScript 5.0 or later. Versions 5.0 to 7.0 are tested with `skipLibCheck: true`. Without that option, the type declarations of Mongoose and `@types/node` need a newer TypeScript version.
- ESM and CommonJS.

## Contributing

To set up the repository, run the checks or work on the documentation, see [CONTRIBUTING.md](CONTRIBUTING.md). The changes of each version are in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
