# mongoose-utility-kit

A set of utility functions and plugins to simplify common `mongoose` operations. Designed for `TypeScript` and `mongoose` projects with strict type safety.

[![npm](https://nodei.co/npm/mongoose-utility-kit.png)](https://www.npmjs.com/package/mongoose-utility-kit)

## Features

- **Type-safe**: Built with TypeScript for robust type checking.
- **Efficient**: Reduces redundant database queries and simplifies data transformations.
- **Flexible**: Handles documents, ObjectIds, and string IDs seamlessly.
- **Population Ready**: Designed for mongoose documents with populated references.
- **Data Transformation**: Provides plugins to convert query results into `Map` or `Record` objects.

## Installation

[mongoose](https://www.npmjs.com/package/mongoose) 8.x or 9.x is required as peer dependency, and Node.js 24 or later

```sh
npm install mongoose-utility-kit
```

or

```sh
yarn add mongoose-utility-kit
```

## TypeScript Usage Notes

These helpers are designed for mongoose projects using TypeScript with proper document typing. For best results:

1. Define your hydrated document types using mongoose's `HydratedDocument`:

```ts
// user.ts
import { HydratedDocument } from 'mongoose';

export interface IUser {
  name: string;
  email: string;
}

export interface IUserDocumentOverrides { /* ... */ }

export interface IUserVirtuals { /* ... */ }

export type UserHydratedDocument = HydratedDocument<IUser, IUserDocumentOverrides & IUserVirtuals>;
```

2. Use `PopulatedDoc` for population references:

```ts
// comment.ts
import { Types, PopulatedDoc } from "mongoose";
import { UserHydratedDocument } from "./user";

export interface IComment {
  user: PopulatedDoc<UserHydratedDocument>;
  text: string;
}
```

## Usage

### Utility Functions

#### `isPopulated`

Type guard to check if a `PopulatedDoc` field is a populated document or a raw id (an ObjectId, also one created by another copy of `bson`, a string or a number):

```ts
import { isPopulated } from "mongoose-utility-kit";

const comment = await Comment.findById(someId).orFail();

if (isPopulated(comment.user)) {
  // TypeScript knows comment.user is UserHydratedDocument
  console.log(comment.user.name);
} else {
  // comment.user is an ObjectId, or undefined if the field is not set
  console.log(comment.user?.toString());
}
```

#### `ensurePopulated`

Assertion version of `isPopulated`. Returns the populated document or throws if the field is not populated:

```ts
import { ensurePopulated } from "mongoose-utility-kit";

const comment = await Comment.findById(someId).populate("user").orFail();
const user = ensurePopulated(comment.user);
// TypeScript knows user is UserHydratedDocument
console.log(user.name);

// Without population — throws Error
const comment2 = await Comment.findById(someId).orFail();
ensurePopulated(comment2.user); // Error: Expected a populated document
```

#### `getPopulatedDocumentId`

Extract the `_id` as a string from a field that may or may not be populated. Works with ObjectIds and with string or numeric ids:

```ts
import { getPopulatedDocumentId } from "mongoose-utility-kit";

// With ObjectId reference
const comment = await Comment.findById(someId).orFail();
getPopulatedDocumentId(comment.user); // '507f191e810c19729de860ea'

// With populated document
const comment = await Comment.findById(someId)
  .populate<{ user: UserHydratedDocument }>("user")
  .orFail();
getPopulatedDocumentId(comment.user); // '507f191e810c19729de860ea'
```

#### `toObjectId`

Convert a string, ObjectId, or Document to a `Types.ObjectId`:

```ts
import { toObjectId } from "mongoose-utility-kit";

// From an ObjectId — returns as-is
toObjectId(someObjectId);

// From a string — constructs a new ObjectId
toObjectId("507f191e810c19729de860ea");

// From a Document — converts its _id
toObjectId(userDocument);

// Throws on invalid string
toObjectId("invalid"); // Error!

// Throws on anything that is not an id, instead of generating a new ObjectId
toObjectId(undefined as any); // Error: Cannot convert undefined to an ObjectId
```

#### `areIdsEqual`

Compare two values by their underlying MongoDB ID. Accepts strings, numbers, ObjectIds, Documents, lean documents and populated documents. Returns `false` when an ID cannot be determined: `null`, `undefined`, or a document without `_id`:

```ts
import { areIdsEqual } from "mongoose-utility-kit";

areIdsEqual(user._id, comment.user);               // true (ObjectId vs PopulatedDoc)
areIdsEqual(user, "507f191e810c19729de860ea");       // true (Document vs string)
areIdsEqual(user._id, otherUser._id);               // false
areIdsEqual(null, user._id);                         // false

areIdsEqual(user, User.findById(id));                // Type error: await the query first
```

#### `findOrReturnInstance`

Avoid redundant queries: returns the document if already hydrated, otherwise fetches it by ID with `findById`, which casts the ID according to the schema. Accepts ObjectIds, string IDs and the type of the document's `_id`. `null` and `undefined` (e.g. a `PopulatedDoc` field that is not set) are treated as not found:

```ts
import { findOrReturnInstance } from "mongoose-utility-kit";

// With ObjectId — fetches from DB
const user = await findOrReturnInstance(comment.user, UserModel);

// With string ID — fetches from DB
const user = await findOrReturnInstance("507f191e810c19729de860ea", UserModel);

// With populated document — returns it directly, no DB query
const user = await findOrReturnInstance(comment.user, UserModel);

// With custom error
const user = await findOrReturnInstance(
  someId,
  UserModel,
  new Error("User not found"),
);

// With error factory
const user = await findOrReturnInstance(
  someId,
  UserModel,
  () => new Error("User not found"),
);
```

#### `findOrReturnManyInstances`

Batch version of `findOrReturnInstance`. Separates already-hydrated documents from IDs, performs a single `$in` query for the missing ones, and returns the combined result. Accepts arrays (also readonly) of documents, ObjectIds, string IDs, `null` and `undefined`, such as a field of `PopulatedDoc` references:

```ts
import { findOrReturnManyInstances } from "mongoose-utility-kit";

const inputs = [
  existingUserDocument,          // already hydrated — no query needed
  new Types.ObjectId("..."),     // ObjectId — will be fetched
  "507f191e810c19729de860ea",    // string ID — will be fetched
  undefined,                     // skipped
];

const users = await findOrReturnManyInstances(inputs, UserModel);

// A field of references
const projects = await findOrReturnManyInstances(customer.projects, ProjectModel);
```

### Mongoose Plugins

These plugins add query helpers that transform results into `Map` or `Record` objects, keyed by `_id` as a string.

- **toMap()**: Returns a `Map<string, T>`.
- **toRecords()**: Returns a `Record<string, T>` (plain object).

`T` is the type of the documents returned by the query the helper is called on: hydrated documents for `find()`, lean documents after `.lean()`, the type passed to `.lean<T[]>()`, projected documents when the projection is typed (Mongoose 9).

The helpers work on `find()`, `findOne()` and `findById()` queries; with `findOne()` and `findById()` the result has one entry, or none if no document is found. On any other query (e.g. `findOneAndUpdate()`, whose transforms Mongoose applies before hydrating the document) the query rejects. It also rejects if a document has no `_id`, e.g. because the projection excludes it.

#### Integration

1. Import the plugins and type helpers:

    ```ts
    import {
      toMap, ToMapQueryHelpers,
      toRecords, ToRecordsQueryHelpers,
    } from "mongoose-utility-kit";
    ```

2. Register the plugins with your schema:

    ```ts
    type MyModelHydratedDocument = HydratedDocument<IMyModel>;

    type MyModelType = Model<
      IMyModel,
      ToMapQueryHelpers<IMyModel, MyModelHydratedDocument> &
        ToRecordsQueryHelpers<IMyModel, MyModelHydratedDocument>,
      {},
      {},
      MyModelHydratedDocument
    >;

    const schema = new mongoose.Schema<IMyModel, MyModelType>({
      name: String,
      value: Number,
    });

    schema.plugin(toMap);
    schema.plugin(toRecords);

    const MyModel = mongoose.model<IMyModel, MyModelType>("MyModel", schema);
    ```

    The value type comes from the query, so models with virtuals need no extra parameter. The first and third generic parameters (`RawDocType`, `TVirtuals`) are no longer used: they are still accepted, so existing declarations such as `ToMapQueryHelpers<IMyModel, MyModelHydratedDocument, IMyModelVirtuals>` keep compiling.

    If the model also passes the query helpers to `SchemaOptions` and `Schema`, `schema.plugin(toMap)` works the same way.

#### Examples

```ts
// Converts the query result to a Map
const myMap = await MyModel.find({}).toMap();
// Map<string, MyModelHydratedDocument>

// Converts the query result to a Record
const myRecords = await MyModel.find({}).toRecords();
// Record<string, MyModelHydratedDocument>

// Works with lean queries
const leanMap = await MyModel.find({}).lean().toMap();
// Map<string, lean document> (the element type of MyModel.find({}).lean())

// Works with lean queries + virtuals
const leanVirtualsMap = await MyModel.find({})
  .lean<(IMyModel & IMyModelVirtuals)[]>({ virtuals: true })
  .toMap();
// Map<string, IMyModel & IMyModelVirtuals>

// Works with projections
const namesMap = await MyModel.find({}, { name: 1 }).lean().toMap();
// Mongoose 9: the values have only `_id` and `name`

// Works with findOne() and findById()
const oneMap = await MyModel.findById(id).toMap();
// Map<string, MyModelHydratedDocument> with one entry, or empty

// Batch loading by id, e.g. in a DataLoader
const byId = await MyModel.find({ _id: { $in: ids } }).toMap();
const docs = ids.map((id) => byId.get(id) ?? null);
// (MyModelHydratedDocument | null)[]
```

## API Reference

### `isPopulated`

```ts
function isPopulated<HydratedDocType extends Document<any>>(
  value: PopulatedDoc<HydratedDocType>
): value is HydratedDocType;
```

**Returns:** `true` if the value is a populated document, `false` if it's a raw id (ObjectId, string, number, other BSON values), `null`, or `undefined`.

### `ensurePopulated`

```ts
function ensurePopulated<HydratedDocType extends Document<any>>(
  value: PopulatedDoc<HydratedDocType>
): HydratedDocType;
```

**Returns:** The populated document with its type narrowed.
**Throws:** `Error` if the value is not a populated document.

### `getPopulatedDocumentId`

```ts
function getPopulatedDocumentId<HydratedDocType extends Document<any>>(
  populatedDocument: PopulatedDoc<HydratedDocType>
): string;
```

**Handles:** Populated documents (hydrated or lean) and raw ids: ObjectIds, strings, numbers.
**Throws:** `Error` if the value is `null`, `undefined` or has no `_id`.

### `toObjectId`

```ts
function toObjectId(
  value: string | Types.ObjectId | Document
): Types.ObjectId;
```

**Returns:** A `Types.ObjectId`. An ObjectId created by another copy of `bson` is converted; a document's `_id` is converted as well.
**Throws:** `Error` if a string value is not a valid 24-character hex ObjectId, or if the value is not an id (`null`, `undefined`, a number, a document without `_id`). It never generates a new ObjectId.

### `areIdsEqual`

```ts
function areIdsEqual(
  a: string | number | Types.ObjectId | { _id?: unknown } | null | undefined,
  b: string | number | Types.ObjectId | { _id?: unknown } | null | undefined
): boolean;
```

**Returns:** `true` if both values resolve to the same ID string. Returns `false` if either ID cannot be determined: `null`, `undefined`, or a document without `_id`.

### `findOrReturnInstance`

```ts
async function findOrReturnInstance<HydratedDocType extends Document<any>>(
  docOrId: HydratedDocType | HydratedDocType['_id'] | Types.ObjectId | string | null | undefined,
  MongooseModel: Model<any, any, any, any, HydratedDocType>,
  err?: Error | (() => Error)
): Promise<HydratedDocType>;
```

**Throws:** Default error or custom error if the document is not found or the ID is `null`/`undefined`; a `CastError` if the ID is not valid for the schema.

### `findOrReturnManyInstances`

```ts
async function findOrReturnManyInstances<HydratedDocType extends Document<any>>(
  docOrIds: ReadonlyArray<
    HydratedDocType | HydratedDocType['_id'] | Types.ObjectId | string | null | undefined
  >,
  MongooseModel: Model<any, any, any, any, HydratedDocType>
): Promise<HydratedDocType[]>;
```

> **Note:** The provided instances come first, followed by the documents found. Non-existent IDs are silently omitted from the result (consistent with `find({ _id: { $in: [...] } })` behavior), `null` and `undefined` are skipped. IDs are cast by Mongoose according to the schema, so string IDs work with any `_id` type; an invalid ID rejects with a `CastError`.

### `ToMapQueryHelpers`

```ts
interface ToMapQueryHelpers<RawDocType, HydratedDocType, TVirtuals = {}> {
  // find(): hydrated, lean, lean<T[]>(), projected documents
  toMap<TDoc extends object>(
    this: QueryWithHelpers<TDoc[], HydratedDocType>
  ): QueryWithHelpers<Map<string, TDoc>, HydratedDocType>;
  // findOne() / findById()
  toMap<TDoc extends { _id?: unknown }>(
    this: QueryWithHelpers<TDoc | null, HydratedDocType>
  ): QueryWithHelpers<Map<string, TDoc>, HydratedDocType>;
}
```

`RawDocType` and `TVirtuals` are no longer used and are kept for backward compatibility.

### `ToRecordsQueryHelpers`

```ts
interface ToRecordsQueryHelpers<RawDocType, HydratedDocType, TVirtuals = {}> {
  toRecords<TDoc extends object>(
    this: QueryWithHelpers<TDoc[], HydratedDocType>
  ): QueryWithHelpers<Record<string, TDoc>, HydratedDocType>;
  toRecords<TDoc extends { _id?: unknown }>(
    this: QueryWithHelpers<TDoc | null, HydratedDocType>
  ): QueryWithHelpers<Record<string, TDoc>, HydratedDocType>;
}
```

## Development

The repository uses the latest Node.js 24 (see `.nvmrc`):

```sh
nvm use
yarn install
```

```sh
yarn build      # ESM + CommonJS bundles and declarations with tsdown
yarn test       # runtime tests (Jest + mongodb-memory-server)
yarn typecheck  # type checking with TypeScript 7 and 6, including the type tests in tests/types
yarn ci         # build, attw, lint, typecheck, test
```

Linting uses ESLint 10 with the rules of `eslint-config-airbnb-base` ported to the flat config (`eslint/airbnb-base.js`, with formatting rules from `@stylistic/eslint-plugin` and import rules from `eslint-plugin-import-x`); the project's own preferences are in `eslint.config.js`.

Tests use `mongodb-memory-server` for in-memory MongoDB testing. The type tests in `tests/types/*.test-d.ts` use [`expect-type`](https://github.com/mmkal/expect-type) and are only checked by the TypeScript compilers.

TypeScript 7 and 6 are installed side by side, as [recommended](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) while tools adopt TypeScript 7:

- `@typescript/native` is TypeScript 7: its native `tsc` is the main type check.
- `typescript` is `@typescript/typescript6`, the TypeScript 6 compiler API used by the tools that do not support TypeScript 7 yet (ts-jest, typescript-eslint, the declarations of tsdown); its compiler is `tsc6`.

`yarn test` runs Jest with `--experimental-vm-modules`: the MongoDB driver used by Mongoose 9 loads `os` with a dynamic `import()`, which fails in Jest's default CommonJS environment and makes the connection fail with `Missing required sub-document 'driver' in the client metadata document`.

## Compatibility

- mongoose 8.x / 9.x
- TypeScript 5.0+ (verified with 5.0 to 7.0 and `skipLibCheck: true`; without it, the declarations of Mongoose and `@types/node` themselves need a newer TypeScript)
- Node.js 24+

## License

MIT
