import { Query, QueryWithHelpers, Schema } from 'mongoose';
import { getDocumentEntries, getQueryOp } from './utils';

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
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export interface ToMapQueryHelpers<RawDocType, HydratedDocType, TVirtuals = {}> {
  /**
   * Converts the documents found by a `find()` query into a `Map` keyed by their `_id` as a
   * string, keeping the type of the documents (hydrated, lean, projected).
   *
   * @throws {Error} When the query runs, if a document has no `_id` (e.g. the projection
   * excludes it).
   */
  toMap<TDoc extends object>(
    this: QueryWithHelpers<TDoc[], HydratedDocType>,
  ): QueryWithHelpers<Map<string, TDoc>, HydratedDocType>;
  /**
   * Converts the document found by a `findOne()` or `findById()` query into a `Map` with one
   * entry keyed by its `_id` as a string, or an empty `Map` if no document is found.
   *
   * @throws {Error} When the query runs, if the document has no `_id` (e.g. the projection
   * excludes it).
   */
  toMap<TDoc extends { _id?: unknown }>(
    this: QueryWithHelpers<TDoc | null, HydratedDocType>,
  ): QueryWithHelpers<Map<string, TDoc>, HydratedDocType>;
}

/**
 * Mongoose plugin that adds the `toMap()` query helper.
 *
 * `toMap()` is supported on `find()`, `findOne()` and `findById()` queries: on any other query it
 * rejects when the query runs.
 *
 * @param schema - The schema of a model whose query helpers include `ToMapQueryHelpers`.
 */
const toMapPlugin = (
  schema: Schema<any, any, any, ToMapQueryHelpers<any, any, any>, any, any, any>,
): void => {
  // eslint-disable-next-line no-param-reassign
  schema.query.toMap = function toMap(this: Query<unknown, unknown>) {
    const query = this;
    const result = query.transform((docs) => new Map<string, any>(
      getDocumentEntries('toMap', getQueryOp(query), docs),
    ));
    return result;
  };
};

export default toMapPlugin;
