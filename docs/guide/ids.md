# Ids

A reference can hold a raw id or a populated document. Ids themselves can be `ObjectId`s, strings or numbers. The helpers below get, convert and compare ids, whatever form they come in.

| You have | You want | Use |
| --- | --- | --- |
| A reference, populated or not | Its id as a string | [`getPopulatedDocumentId()`](#the-id-of-a-reference) |
| A reference, populated or not | Its `ObjectId` | [`getPopulatedObjectId()`](#the-id-of-a-reference) |
| Strings, ObjectIds or documents | `ObjectId`s | [`toObjectId()`, `toObjectIds()`](#converting-to-objectids) |
| Untrusted input | An `ObjectId`, or `undefined` | [`parseObjectId()`](#parsing-untrusted-input) |
| Two ids, documents or references | Whether they are the same | [`areIdsEqual()`](#comparing-ids) |
| A list | Its ids as a `Set`, or the item with a given id | [`toIdSet()`, `includesId()`, `findItemById()`](#lists) |

All of these helpers accept the forms below:

- raw ids;
- hydrated documents;
- lean documents;
- references, populated or not;
- `ObjectId`s created by another copy of `bson` (for example, when two versions of `mongodb` are installed).

## The id of a reference

`getPopulatedDocumentId()` returns the id of a reference as a string. The reference can hold a raw id or a populated document, hydrated or lean:

<<< @/snippets/ids.ts#get-id

If the reference is `null`, `undefined`, or something without an id, the function throws instead of returning `'undefined'`. That way a missing reference fails right away, not later as an id that matches nothing. If a reference is optional, pass `{ optional: true }`: an empty reference then gives `undefined`.

`getPopulatedObjectId()` does the same but returns the `ObjectId`. For example, you can use it in a query filter:

<<< @/snippets/ids.ts#get-object-id

## Converting to ObjectIds

Mongoose casts strings to `ObjectId`s in query filters, but not in aggregation pipelines. `toObjectId()` converts one of these to an `ObjectId`:

- a hex string;
- an `ObjectId`;
- the `_id` of a document.

`toObjectIds()` converts a whole list. If a value is invalid, its error message gives that value's index:

<<< @/snippets/ids.ts#to-object-id

::: warning These functions never generate a new ObjectId
Both functions throw for `null`, `undefined`, numbers and strings that are not ObjectIds. Before 0.5, `toObjectId(undefined)` returned a new, random `ObjectId`.
:::

## Parsing untrusted input

`parseObjectId()` returns `undefined` instead of throwing, for example for an id from a URL or a request body:

<<< @/snippets/ids.ts#parse

It is stricter than `ObjectId.isValid()`. It accepts only `ObjectId`s and 24-character hex strings, in any case. It rejects other 12-character strings, such as `'hello world!'`, which `isValid()` accepts.

## Comparing ids

`areIdsEqual()` compares two values by their ids. Each value can be a raw id, a document (hydrated or lean) or a reference, in any combination:

<<< @/snippets/ids.ts#compare

`null`, `undefined` and documents without an `_id` are never equal to anything, including each other. Because the parameters are typed, passing a query or a promise by mistake (for example, a forgotten `await`) is a type error.

## Lists

To check many ids, collect them once in a `Set` with `toIdSet()` instead of comparing every pair. `includesId()` and `findItemById()` look for one id in a list. Their optional third argument reads the id of each item:

<<< @/snippets/ids.ts#lists

The ids are compared as strings, so an `ObjectId` and its hex string count as the same id. `toIdSet()` skips `null` and `undefined`, and throws a `TypeError` for any other value without an id. `includesId()` and `findItemById()` skip the items without an id. They throw a `TypeError` if the id you look for is neither an id nor a document with one, and never find `null` or `undefined`.
