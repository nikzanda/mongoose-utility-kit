---
"mongoose-utility-kit": patch
---

Fixed the type of `loadPopulated()` with a model: it resolves to the model's hydrated document (`HydratedDocOf<TModel>`) or the loader's value, instead of the type of the populated member of the reference. A reference typed as `PopulatedDoc<Document<Types.ObjectId> & IProject>` now resolves to `ProjectDocument`, so a resolver whose return type is fixed elsewhere (e.g. by GraphQL codegen mappers) no longer needs a cast, and lean documents are accepted with the model, as at runtime they are loaded again by id.
