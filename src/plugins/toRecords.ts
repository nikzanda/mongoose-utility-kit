import { Query, QueryWithHelpers, Schema } from 'mongoose';
import { DocumentKey } from './keys';
import { assertKey, getDocumentEntries, getQueryOp } from './utils';

/**
 * Query helpers added by the `toRecords` plugin.
 *
 * `toRecords()` resolves to a plain object keyed by each document's `_id` as a string. The values
 * have the type of the elements of the query it is called on: hydrated documents for `find()`,
 * lean documents for `find().lean()`, `T` for `find().lean<T[]>()`, projected documents when the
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
 *   ToRecordsQueryHelpers<IMyModel, MyModelHydratedDocument>,
 *   {},
 *   {},
 *   MyModelHydratedDocument
 * >;
 *
 * const docs = await MyModel.find().toRecords(); // Record<string, MyModelHydratedDocument>
 * const leanDocs = await MyModel.find().lean().toRecords(); // Record<string, lean doc type>
 * ```
 *
 * @category Query plugins
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export interface ToRecordsQueryHelpers<RawDocType, HydratedDocType, TVirtuals = {}> {
  /**
   * Converts the documents found by a `find()` query into a plain object keyed by their `_id` as
   * a string, or by `key`, keeping the type of the documents (hydrated, lean, projected).
   *
   * @param key - How to key the documents instead of their `_id`: a top-level path whose value is
   * an id or a reference, or a function. Documents whose key is `null` or `undefined` are left
   * out; if several documents have the same key, the last one wins.
   * @throws {Error} When the query runs, without `key`, if a document has no `_id` (e.g. the
   * projection excludes it).
   */
  toRecords<TDoc extends object>(
    this: QueryWithHelpers<TDoc[], HydratedDocType>,
    key?: DocumentKey<TDoc>,
  ): QueryWithHelpers<Record<string, TDoc>, HydratedDocType>;
  /**
   * Converts the document found by a `findOne()` or `findById()` query into a plain object with
   * one entry keyed by its `_id` as a string (or by `key`), or an empty object if no document is
   * found.
   *
   * @param key - How to key the document instead of its `_id` (see the `find()` overload).
   * @throws {Error} When the query runs, without `key`, if the document has no `_id` (e.g. the
   * projection excludes it).
   */
  toRecords<TDoc extends { _id?: unknown }>(
    this: QueryWithHelpers<TDoc | null, HydratedDocType>,
    key?: DocumentKey<TDoc>,
  ): QueryWithHelpers<Record<string, TDoc>, HydratedDocType>;
}

/**
 * Mongoose plugin that adds the `toRecords()` query helper.
 *
 * `toRecords()` is supported on `find()`, `findOne()` and `findById()` queries: on any other query
 * it rejects when the query runs.
 *
 * @param schema - The schema of a model whose query helpers include `ToRecordsQueryHelpers`.
 *
 * @category Query plugins
 */
const toRecordsPlugin = (
  schema: Schema<any, any, any, ToRecordsQueryHelpers<any, any, any>, any, any, any>,
): void => {
  // eslint-disable-next-line no-param-reassign
  schema.query.toRecords = function toRecords(
    this: Query<unknown, unknown>,
    key?: DocumentKey<any>,
  ) {
    assertKey('toRecords', key, false);
    const query = this;
    const result = query.transform((docs): Record<string, any> => Object.fromEntries(
      getDocumentEntries<any>('toRecords', getQueryOp(query), docs, key),
    ));
    return result;
  };
};

export default toRecordsPlugin;
