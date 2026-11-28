---
layout: home

hero:
  name: mongoose-utility-kit
  text: Type-safe helpers for Mongoose
  tagline: Read and compare ids, handle populated references, find documents by id, turn query results into Maps and batch lookups with DataLoader. Typed for Mongoose 8 and 9.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: API reference
      link: /api/

features:
  - icon: 🪪
    title: Ids
    details: Get the id of a reference whether it is populated or not, convert and compare ids, look up ids in lists.
    link: /guide/ids
  - icon: 🔗
    title: Populated references
    details: Type guards that tell a populated document from a raw id and narrow your PopulatedDoc fields.
    link: /guide/populated-references
  - icon: 🔎
    title: Finding documents
    details: Find documents by id with one query, in the order of the ids, with a clear error for the missing ones.
    link: /guide/finding-documents
  - icon: 🗺️
    title: Query plugins
    details: toMap(), toRecords() and toGroupedMap() turn query results into Maps keyed by id or by a reference, keeping their types.
    link: /guide/query-plugins
  - icon: 📦
    title: DataLoader
    details: Loaders by id or by field that batch the lookups of a tick into a single query, e.g. for GraphQL resolvers.
    link: /guide/dataloader
  - icon: 🛡️
    title: Typed and tested
    details: Hydrated, lean and projected documents keep their types. Tested on Mongoose 8 and 9, TypeScript 6 and 7, ESM and CommonJS.
    link: /guide/getting-started
---

## At a glance

::: code-group

<<< @/snippets/quick-start.ts#ids [Ids]

<<< @/snippets/quick-start.ts#find [Find by id]

<<< @/snippets/quick-start.ts#plugins [Query plugins]

<<< @/snippets/quick-start.ts#dataloader [DataLoader]

:::
