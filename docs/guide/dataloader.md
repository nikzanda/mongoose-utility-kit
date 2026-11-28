# DataLoader

[DataLoader](https://github.com/graphql/dataloader) collects the lookups made in the same tick and runs them as one batch. In GraphQL resolvers, for example, the authors of 100 comments take one query instead of 100. The `mongoose-utility-kit/dataloader` entry point creates DataLoaders for Mongoose models.

## Installation

`dataloader` is an optional peer dependency. Install it to use this entry point:

::: code-group

```sh [npm]
npm install dataloader
```

```sh [yarn]
yarn add dataloader
```

```sh [pnpm]
pnpm add dataloader
```

:::

The main entry point, `mongoose-utility-kit`, does not need `dataloader`.

## Creating the loaders

<<< @/snippets/dataloader.ts#create

| Function | Key | Resolves to |
| --- | --- | --- |
| `createByIdLoader(Model, options?)` | `_id` | The document, or `null` |
| `createByFieldLoader(Model, path, options?)` | The value of `path`, such as a unique field | The first document with that value, or `null` |
| `createManyByFieldLoader(Model, path, options?)` | The value of `path`, such as a reference to a parent | All the documents with that value, or `[]` |

Options:

- `filter`: conditions added to every batch query, such as a tenant. Documents that do not match count as missing.
- `onMissing`: only for `createByIdLoader()` and `createByFieldLoader()`. It returns the error for a key without a document. `load()` then rejects with that error instead of resolving to `null`.
- `dataLoader`: options passed to DataLoader (`cache`, `maxBatchSize`, `batchScheduleFn`, `cacheMap`, `name`). `cacheKeyFn` is the exception: the loaders set it themselves to normalize the keys.

For an array path, such as an array of references, every element is a key: a document can match several keys.

::: warning Create the loaders for each request
A DataLoader caches what it loads. If the loaders are shared between requests, users get stale documents, or documents they are not allowed to see. Create the loaders once per request, for example in the GraphQL context.
:::

## Loading

<<< @/snippets/dataloader.ts#load

Keys can be `ObjectId`s, strings or numbers. An `ObjectId` and its hex string are the same key: they share the cache entry and the place in the batch.

## Populated references

`loadPopulated()` returns a reference that is already populated. If it is not, it loads it with the loader. This is the usual resolver for a `PopulatedDoc` field:

<<< @/snippets/dataloader.ts#load-populated

Without the model, the result has the type of the populated member of the reference, or of what the loader resolves to. For `null` and `undefined`, `loadPopulated()` rejects, so use it on required references or check them first.

### With the model

Pass the model as the third argument if only its hydrated documents should count as populated: a lean document is then loaded again by its id. The result is then the model's hydrated document (`HydratedDocOf<typeof Model>`), or what the loader resolves to, whatever the type of the reference:

<<< @/snippets/dataloader.ts#load-populated-model

Without `Project`, the result would be `(Document<Types.ObjectId> & IProject) | ProjectDocument`: the populated member of the reference has no `__v` and none of the model's virtuals, so it is not a `ProjectDocument`. Pass the model when the return type is fixed elsewhere, as with the mappers of GraphQL Code Generator.
