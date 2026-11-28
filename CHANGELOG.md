# mongoose-utility-kit

## 0.5.1

### Patch Changes

- 9649a5a: Fixed the type of `loadPopulated()` with a model: it resolves to the model's hydrated document (`HydratedDocOf<TModel>`) or the loader's value, instead of the type of the populated member of the reference. A reference typed as `PopulatedDoc<Document<Types.ObjectId> & IProject>` now resolves to `ProjectDocument`, so a resolver whose return type is fixed elsewhere (e.g. by GraphQL codegen mappers) no longer needs a cast, and lean documents are accepted with the model, as at runtime they are loaded again by id.

## 0.5.0

### Minor Changes

- 9188591: Added new utilities:

  - `findByIds(modelOrFindQuery, ids, { onMissing })`: finds documents by id with a single `$in` query and returns them in the order of the ids, without duplicates, skipping the query when there are no ids; missing documents throw the new `DocumentsNotFoundError` (an extension of Mongoose's `DocumentNotFoundError` with `modelName` and `missingIds`), an error of your own, or are ignored. With a `find()` query, its filter, projection, population and `lean()` apply.
  - `toMap(key)` and `toRecords(key)`: key the documents by a top-level path (an id or a reference, populated or not) or by a function instead of `_id`.
  - `toGroupedMap(key, { keys })`, added by the `toMap` plugin: groups the documents one-to-many, also by an array of references, optionally creating the requested groups in advance.
  - `isPopulated(value, Model)` and `ensurePopulated(value, Model)`: accept only hydrated documents of the model (`instanceof`), so a lean document is no longer narrowed to a hydrated one.
  - Types `HydratedDocOf<typeof Model>`, `RawDocOf<typeof Model>`, `AnyModel` and `IdLike`.
  - Id helpers: `getPopulatedObjectId` (the ObjectId of a reference, populated or not), the `{ optional: true }` option of `getPopulatedDocumentId` and `getPopulatedObjectId` (`undefined` instead of an error for references that are not set), `toObjectIds` (lists, e.g. for aggregations), `parseObjectId` (an ObjectId or `undefined`, strict about hex strings), `toIdSet`, `includesId` and `findItemById` (lists compared by id, optionally reading the id of each item).
  - `mongoose-utility-kit/dataloader`, a separate entry point that needs the optional peer dependency `dataloader`: `createByIdLoader`, `createByFieldLoader` and `createManyByFieldLoader` batch the lookups of a tick into a single `$in` query (with a `filter`, an `onMissing` error, and keys that can be ObjectIds or strings sharing the cache), and `loadPopulated` returns a populated reference or loads it.

- 9419da9: Updated the requirements:

  - Node.js 24 or later is required (`engines.node` was `>=18`): Node.js 18 and 20 are no longer supported upstream.
  - The `mongoose` peer dependency is now `^8.0.0 || ^9.0.0` (was `>=8`), the versions the package is tested with.

- 2caa4c7: Fixed the types of `toMap` and `toRecords` and several edge cases of the other utilities.

  **`toMap` / `toRecords`**

  - The values now have the type of the documents returned by the query: hydrated documents for `find()` (previously typed as raw documents when the model had no virtuals, or on Mongoose 9 also with virtuals), lean documents for `.lean()` (now the exact lean type of Mongoose), the type passed to `.lean<T[]>()`, and projected documents (typed projections of Mongoose 9 were rejected).
  - `findOne()` and `findById()` are now typed (`Map`/`Record` with one entry, or empty), as they already worked at runtime.
  - On queries other than `find()`, `findOne()` and `findById()` the query rejects with a clear error, and so it does when a document has no `_id` (e.g. a projection excluding it) instead of failing with a `TypeError`.
  - The `RawDocType` and `TVirtuals` parameters of `ToMapQueryHelpers` and `ToRecordsQueryHelpers` are no longer used, but still accepted.

  **Other utilities**

  - `toObjectId` throws for `null`, `undefined`, numbers and documents without `_id`, instead of returning a newly generated ObjectId; it converts a document's `_id` and ObjectIds created by another copy of `bson`.
  - `areIdsEqual` no longer accepts any value (its parameters were typed as `any`): a query or a promise is a type error. It returns `false` for documents without `_id` instead of throwing.
  - `getPopulatedDocumentId` supports string and numeric ids and falsy ids such as `0`.
  - `isPopulated` and `ensurePopulated` treat an ObjectId created by another copy of `bson` as not populated.
  - `findOrReturnInstance` accepts `null` and `undefined` (not found) and the type of the document's `_id`, so `PopulatedDoc` fields can be passed directly.
  - `findOrReturnManyInstances` accepts readonly arrays, `PopulatedDoc` arrays, `null` and `undefined` (skipped), and lets Mongoose cast the ids according to the schema: string ids work with any `_id` type, and an invalid id rejects with a `CastError` instead of a `BSONError`.
  - The functions accepting documents now also accept documents whose `_id` is not an ObjectId.

### Patch Changes

- c056669: Added a documentation site with guides, type-checked examples and the API reference: https://nikzanda.github.io/mongoose-utility-kit/. The README is now a short overview that links to it.
- 76c92b1: The package is now built with tsdown instead of tsup, with the same entry points (`dist/index.js` and `dist/index.d.ts` for ESM, `dist/index.cjs` and `dist/index.d.cts` for CommonJS) and exports. The published package now contains only the build output, the README, the license and the changelog: sources, tests and repository configuration are no longer included.

## 0.4.0

### Minor Changes

- 2d3c352: Added new utility functions: isPopulated, ensurePopulated, toObjectId, areIdsEqual.

## 0.3.0

### Minor Changes

- 794bd55: added overload type of toMap & toRecords to handle virtuals

## 0.2.0

### Minor Changes

- 9217086: fixed ToMapQueryHelpers & ToRecordsQueryHelpers interfaces

## 0.1.0

### Minor Changes

- 9bd9c4c: Added "toMap" and "toRecords" plugins. Added type "ExtractDocType".

## 0.0.1

### Patch Changes

- c44e2a0: Prepare for initial release

## 0.0.1

### Patch Changes

- ca2388e: added getPopulatedDocumentId, findOrReturnInstance and findOrReturnManyInstances functions
