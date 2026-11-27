---
"mongoose-utility-kit": minor
---

Fixed the types of `toMap` and `toRecords` and several edge cases of the other utilities.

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
