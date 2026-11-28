# Query plugins

The `toMap` and `toRecords` plugins add query helpers. These helpers turn the documents found by a query into a `Map` or a plain object, keyed by `_id` or by another key. The documents keep their type.

| Helper | Plugin | Result |
| --- | --- | --- |
| `toMap(key?)` | `toMap` | `Map<string, T>` |
| `toGroupedMap(key, options?)` | `toMap` | `Map<string, T[]>` |
| `toRecords(key?)` | `toRecords` | `Record<string, T>` |

## Setup

Register the plugins on the schema. Then add their query helpers to the model type, as the second type parameter of `Model`:

<<< @/snippets/models.ts#user

If the model has other query helpers, combine all of them with `&`.

The values get their type from the query, so models with virtuals need nothing more. `ToMapQueryHelpers` and `ToRecordsQueryHelpers` ignore their first and third type parameters (`RawDocType` and `TVirtuals`). They still accept them, so existing declarations keep compiling.

## Maps and records by id

<<< @/snippets/query-plugins.ts#to-map

The keys are the ids as strings, for example `'507f191e810c19729de860ea'`.

## The type of the values

The values have the type the query returns:

| Query | Values |
| --- | --- |
| `find()` | Hydrated documents |
| `.lean()` | Lean documents |
| `.lean<T[]>()` | `T` |
| A typed projection (Mongoose 9) | Only the projected fields |

<<< @/snippets/query-plugins.ts#query-types

The helpers work on `find()`, `findOne()` and `findById()` queries. With `findOne()` and `findById()`, the result has one entry, or none if nothing matches. On any other query, such as `findOneAndUpdate()`, the query rejects with an error (see [Mongoose issue #16770](https://github.com/Automattic/mongoose/issues/16770)). When the key is `_id`, the query also rejects if a document has no `_id`, for example because the projection excludes it.

## Other keys

Instead of `_id`, you can key the documents by:

- a top-level path whose value is an id or a reference (a populated reference counts as its `_id`);
- a function that returns the key.

<<< @/snippets/query-plugins.ts#keys

Documents whose key is `null` or `undefined` are left out. If several documents have the same key, the last one wins: use `toGroupedMap()` to keep them all.

## Groups

`toGroupedMap()` groups the documents one-to-many, into a `Map<string, T[]>`. If the key is an array, such as an array of references, each document goes into the group of every element. The `keys` option creates groups in advance, in the order given, even if they stay empty. It is useful when every requested key needs an entry, as in a DataLoader batch:

<<< @/snippets/query-plugins.ts#groups
