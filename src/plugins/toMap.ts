import { Query, QueryWithHelpers, Schema } from 'mongoose';
import { DocumentGroupKey, DocumentKey, ToGroupedMapOptions } from './keys';
import {
  assertKey,
  getDocumentEntries,
  getQueryOp,
  groupDocuments,
} from './utils';

/**
 * Query helpers added by the `toMap` plugin.
 *
 * `toMap()` resolves to a `Map` keyed by each document's `_id` as a string. The values have the
 * type of the elements of the query it is called on: hydrated documents for `find()`, lean
 * documents for `find().lean()`, `T` for `find().lean<T[]>()`, projected documents when the
 * projection is typed (Mongoose 9), the document for `findOne()` and `findById()`.
 *
 * @template RawDocType - No longer used: kept so that existing declarations keep compiling.
 * @template HydratedDocType - The hydrated document type of the model.
 * @template TVirtuals - No longer used: kept so that existing declarations keep compiling.
 *
 * @example
 * ```ts
 * type MyModelType = Model<
 *   IMyModel,
 *   ToMapQueryHelpers<IMyModel, MyModelHydratedDocument>,
 *   {},
 *   {},
 *   MyModelHydratedDocument
 * >;
 *
 * const docs = await MyModel.find().toMap(); // Map<string, MyModelHydratedDocument>
 * const leanDocs = await MyModel.find().lean().toMap(); // Map<string, lean document type>
 * ```
 *
 * @category Query plugins
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export interface ToMapQueryHelpers<RawDocType, HydratedDocType, TVirtuals = {}> {
  /**
   * Converts the documents found by a `find()` query into a `Map` keyed by their `_id` as a
   * string, or by `key`, keeping the type of the documents (hydrated, lean, projected).
   *
   * @param key - How to key the documents instead of their `_id`: a top-level path whose value is
   * an id or a reference, or a function. Documents whose key is `null` or `undefined` are left
   * out; if several documents have the same key, the last one wins (see `toGroupedMap()`).
   * @throws {Error} When the query runs, without `key`, if a document has no `_id` (e.g. the
   * projection excludes it).
   */
  toMap<TDoc extends object>(
    this: QueryWithHelpers<TDoc[], HydratedDocType>,
    key?: DocumentKey<TDoc>,
  ): QueryWithHelpers<Map<string, TDoc>, HydratedDocType>;
  /**
   * Converts the document found by a `findOne()` or `findById()` query into a `Map` with one
   * entry keyed by its `_id` as a string (or by `key`), or an empty `Map` if no document is found.
   *
   * @param key - How to key the document instead of its `_id` (see the `find()` overload).
   * @throws {Error} When the query runs, without `key`, if the document has no `_id` (e.g. the
   * projection excludes it).
   */
  toMap<TDoc extends { _id?: unknown }>(
    this: QueryWithHelpers<TDoc | null, HydratedDocType>,
    key?: DocumentKey<TDoc>,
  ): QueryWithHelpers<Map<string, TDoc>, HydratedDocType>;
  /**
   * Groups the documents found by a `find()` query into a `Map` from each key to the documents
   * that have it (one-to-many), keeping the type of the documents.
   *
   * @param key - How to group the documents: a top-level path whose value is an id, a reference
   * or an array of them, or a function. A document is added to the group of each element of an
   * array, once; documents whose key is `null` or `undefined` are left out.
   * @param options - `keys`: groups to create in advance, in this order, even when empty.
   * @example
   * ```ts
   * // Customers of each project, an empty array for projects without customers
   * const byProject = await Customer.find({ projects: { $in: projectIds } })
   *   .toGroupedMap('projects', { keys: projectIds });
   * ```
   */
  toGroupedMap<TDoc extends object>(
    this: QueryWithHelpers<TDoc[], HydratedDocType>,
    key: DocumentGroupKey<TDoc>,
    options?: ToGroupedMapOptions,
  ): QueryWithHelpers<Map<string, TDoc[]>, HydratedDocType>;
}

/**
 * Mongoose plugin that adds the `toMap()` and `toGroupedMap()` query helpers.
 *
 * They are supported on `find()`, `findOne()` and `findById()` queries: on any other query they
 * reject when the query runs.
 *
 * @param schema - The schema of a model whose query helpers include `ToMapQueryHelpers`.
 *
 * @category Query plugins
 */
const toMapPlugin = (
  schema: Schema<any, any, any, ToMapQueryHelpers<any, any, any>, any, any, any>,
): void => {
  // eslint-disable-next-line no-param-reassign
  schema.query.toMap = function toMap(this: Query<unknown, unknown>, key?: DocumentKey<any>) {
    assertKey('toMap', key, false);
    const query = this;
    const result = query.transform((docs) => new Map<string, any>(
      getDocumentEntries<any>('toMap', getQueryOp(query), docs, key),
    ));
    return result;
  };
  // eslint-disable-next-line no-param-reassign
  schema.query.toGroupedMap = function toGroupedMap(
    this: Query<unknown, unknown>,
    key: DocumentGroupKey<any>,
    options?: ToGroupedMapOptions,
  ) {
    assertKey('toGroupedMap', key, true);
    const query = this;
    // The keys are copied now: an iterable passed as `keys` may be consumed before the query runs
    const keys = options?.keys === undefined ? undefined : [...options.keys];
    const result = query.transform((docs): Map<string, any[]> => groupDocuments(
      getQueryOp(query),
      docs as any[] | null,
      key,
      keys,
    ));
    return result;
  };
};

export default toMapPlugin;
