# Finding documents

## By id, in order

`findByIds()` finds documents with one `$in` query and returns them in the order of the ids:

<<< @/snippets/finding-documents.ts#find-by-ids

How it works:

- It removes duplicate ids and skips `null` and `undefined`, so you get one document per distinct id.
- If no ids are left, it skips the query and returns `[]`.
- Each id can be a raw id, a document or a reference; for a document or a reference it uses the `_id`. Mongoose casts the ids according to the schema, so string ids work too.

### Missing documents

By default, missing documents throw a `DocumentsNotFoundError`. It extends `DocumentNotFoundError`, the error of Mongoose's `orFail()`, and adds the model name and the missing ids. With `onMissing` you can throw your own error instead, or ignore the missing documents:

<<< @/snippets/finding-documents.ts#missing

### With a query

Instead of the model, you can pass a `find()` query. Use it to add a filter (for example, the tenant), a projection, `populate()` or `lean()`. The documents get the type of the query results. Ids that the query's filter excludes count as missing:

<<< @/snippets/finding-documents.ts#query

## A document or its id

`findOrReturnInstance()` turns a reference into a document. If the reference is populated, it returns the document as it is. Otherwise, it finds the document by id:

<<< @/snippets/finding-documents.ts#find-or-return

It throws Mongoose's `DocumentNotFoundError` (or your error) when the document does not exist, and also for `null` and `undefined`. For an id that is not valid for the schema, it throws a `CastError`. Only hydrated documents of the model are returned as they are.

## Arrays of documents or ids

`findOrReturnManyInstances()` does the same for an array of references. It runs one query for all the ids that are not populated:

<<< @/snippets/finding-documents.ts#find-or-return-many

The populated documents come first, followed by those found by the query. It skips missing documents and `null` values instead of throwing. Use `findByIds()` when you need the order of the ids or an error for missing documents.

## Which one should I use?

| | `findByIds()` | `findOrReturnInstance()` | `findOrReturnManyInstances()` |
| --- | --- | --- | --- |
| Input | Ids, documents or references | One document or id | An array of documents or ids |
| Already populated documents | Found again by id | Returned as they are | Returned as they are |
| Order | The order of the ids | n/a | Populated documents first |
| Missing documents | Throw, by default | Throw | Skipped |
| Filter, projection, `lean()` | Yes, with a query | No | No |
