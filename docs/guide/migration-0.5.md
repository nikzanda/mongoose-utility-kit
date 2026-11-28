# Migrating to 0.5

Version 0.5 fixes the types of the query plugins and several edge cases, and adds new utilities. Most projects can upgrade without changes. This page lists what can break and what to do about it.

## Requirements

- Node.js 24 or later (0.4 supported 18 and later).
- Mongoose 8 or 9. The peer dependency is now `^8.0.0 || ^9.0.0` (it was `>=8`).

## `toMap()` and `toRecords()`

- **The values have the type of the query results.** For `find()`, the values are hydrated documents. Before 0.5, they were typed as raw documents for models without virtuals, and on Mongoose 9 for all models. For `.lean()`, the values have Mongoose's exact lean type. Code that worked around the old types (for example, with casts) may need small changes. Usually you can just remove the workarounds.
- **They work only on `find()`, `findOne()` and `findById()`.** Any other query now rejects with an error, instead of producing an unusable result. See [the supported queries](./query-plugins#the-type-of-the-values).
- **A document without an `_id` rejects with a clear error** instead of a `TypeError`. This can happen, for example, when the projection excludes `_id`.
- `ToMapQueryHelpers` and `ToRecordsQueryHelpers` ignore their `RawDocType` and `TVirtuals` type parameters. They still accept them, so you don't have to change your declarations.

## `toObjectId()`

`toObjectId()` throws for `null`, `undefined`, numbers and documents without an `_id`. Before 0.5 it returned a new, random `ObjectId`, which could silently match nothing or create orphan references. If you relied on that to create ids, use `new Types.ObjectId()`.

## `areIdsEqual()`

Its parameters were typed `any`. They are now typed with `IdLike`: raw ids, documents and references. Passing a query or a promise (for example, a forgotten `await`) is now a type error. Documents without an `_id` give `false` instead of throwing.

## `isPopulated()` and `ensurePopulated()`

An `ObjectId` created by another copy of `bson` now counts as not populated, like any other `ObjectId`.

## `findOrReturnManyInstances()`

Mongoose now casts the ids according to the schema. String ids work with any `_id` type, and an invalid id rejects with a `CastError` instead of a `BSONError`.

## What's new

- [`findByIds()`](./finding-documents#by-id-in-order) and `DocumentsNotFoundError`.
- [Keys](./query-plugins#other-keys) for `toMap()` and `toRecords()`, and [`toGroupedMap()`](./query-plugins#groups).
- [`isPopulated()` and `ensurePopulated()` with a model](./populated-references#checking-a-reference).
- New id helpers: [`getPopulatedObjectId()`](./ids#the-id-of-a-reference) and the `{ optional: true }` option, [`toObjectIds()`](./ids#converting-to-objectids), [`parseObjectId()`](./ids#parsing-untrusted-input), and [`toIdSet()`, `includesId()` and `findItemById()`](./ids#lists).
- [`mongoose-utility-kit/dataloader`](./dataloader).
- The types `HydratedDocOf`, `RawDocOf`, `AnyModel` and `IdLike`.

See [the changelog](https://github.com/nikzanda/mongoose-utility-kit/blob/main/CHANGELOG.md) for the full list.
