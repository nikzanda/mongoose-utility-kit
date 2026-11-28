---
"mongoose-utility-kit": minor
---

Added new utilities:

- `findByIds(modelOrFindQuery, ids, { onMissing })`: finds documents by id with a single `$in` query and returns them in the order of the ids, without duplicates, skipping the query when there are no ids; missing documents throw the new `DocumentsNotFoundError` (an extension of Mongoose's `DocumentNotFoundError` with `modelName` and `missingIds`), an error of your own, or are ignored. With a `find()` query, its filter, projection, population and `lean()` apply.
- `toMap(key)` and `toRecords(key)`: key the documents by a top-level path (an id or a reference, populated or not) or by a function instead of `_id`.
- `toGroupedMap(key, { keys })`, added by the `toMap` plugin: groups the documents one-to-many, also by an array of references, optionally creating the requested groups in advance.
- `isPopulated(value, Model)` and `ensurePopulated(value, Model)`: accept only hydrated documents of the model (`instanceof`), so a lean document is no longer narrowed to a hydrated one.
- Types `HydratedDocOf<typeof Model>`, `RawDocOf<typeof Model>`, `AnyModel` and `IdLike`.
- Id helpers: `getPopulatedObjectId` (the ObjectId of a reference, populated or not), the `{ optional: true }` option of `getPopulatedDocumentId` and `getPopulatedObjectId` (`undefined` instead of an error for references that are not set), `toObjectIds` (lists, e.g. for aggregations), `parseObjectId` (an ObjectId or `undefined`, strict about hex strings), `toIdSet`, `includesId` and `findItemById` (lists compared by id, optionally reading the id of each item).
- `mongoose-utility-kit/dataloader`, a separate entry point that needs the optional peer dependency `dataloader`: `createByIdLoader`, `createByFieldLoader` and `createManyByFieldLoader` batch the lookups of a tick into a single `$in` query (with a `filter`, an `onMissing` error, and keys that can be ObjectIds or strings sharing the cache), and `loadPopulated` returns a populated reference or loads it.
