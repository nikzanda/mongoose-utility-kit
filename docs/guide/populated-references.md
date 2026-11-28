# Populated references

A field typed `PopulatedDoc<UserDocument>` holds either the user's id or, after `populate('user')`, the user document. TypeScript cannot know which, so it does not let you read `comment.user.name` until you check.

## Checking a reference

`isPopulated()` is a type guard. Inside the `if`, the reference has the type of the populated document:

<<< @/snippets/populated-references.ts#is-populated

Without a model, `isPopulated()` treats any object with an `_id` (or an `id`) as populated, and that includes a lean document. The type is still narrowed to the hydrated document, so a method such as `save()` would type-check but fail at runtime. Pass the model to accept only its hydrated documents:

<<< @/snippets/populated-references.ts#is-populated-model

With a model, the check is `value instanceof User`. It also accepts documents of the model's discriminators, and it narrows the value to the model's hydrated document type (`HydratedDocOf<typeof User>`), whatever the value's declared type.

## Requiring a populated reference

`ensurePopulated()` is the assertion version: it returns the document with its type narrowed, or throws.

<<< @/snippets/populated-references.ts#ensure-populated

Use it when your own code populates the field, so a raw id can only mean a bug. It takes the model as an optional second argument, just like `isPopulated()`.

## When the reference may not be populated

- To get just the id, use [`getPopulatedDocumentId()`](./ids#the-id-of-a-reference) or `getPopulatedObjectId()`.
- To get the document either way, use [`findOrReturnInstance()`](./finding-documents#a-document-or-its-id). It returns the populated document as it is, otherwise it runs a query. For arrays, use `findOrReturnManyInstances()`.
- If several references are resolved at the same time, as in GraphQL resolvers, use [`loadPopulated()`](./dataloader#populated-references). It batches the lookups of the references that are not populated into one query.
