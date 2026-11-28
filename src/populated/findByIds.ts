import { Query, QueryWithHelpers } from 'mongoose';
import { DocumentsNotFoundError } from '../errors';
import { getQueryOp } from '../plugins/utils';
import { AnyModel, HydratedDocOf, IdLike } from '../types';
import { createIdKeyNormalizer, idToString } from './ids';

/**
 * Options of `findByIds()`.
 *
 * @category Finding documents
 */
export interface FindByIdsOptions {
  /**
   * What to do when some ids are not found (or are excluded by the query's filter):
   * - `'throw'` (default): throw a `DocumentsNotFoundError` with the missing ids;
   * - a function: throw the error it returns for the missing ids;
   * - `'ignore'`: return only the documents found.
   */
  onMissing?: 'throw' | 'ignore' | ((missingIds: string[]) => Error);
}

/**
 * Finds the documents of a model by their ids, in the order of the ids, with a single `$in` query.
 *
 * - Duplicate ids are removed, `null` and `undefined` are skipped: the result has one document per
 *   distinct id.
 * - If no id is left, the query is not executed.
 * - Ids can be raw ids (string, ObjectId, number) or documents and references, whose `_id` is used;
 *   they are cast by Mongoose according to the schema.
 * - By default, missing documents are an error (see `FindByIdsOptions.onMissing`).
 *
 * @template TModel - The type of the model.
 * @param model - The model of the documents.
 * @param ids - The ids of the documents.
 * @param options - Options, e.g. how to handle missing documents.
 * @returns The hydrated documents, in the order of the ids.
 * @throws {DocumentsNotFoundError} If some documents are not found, unless `onMissing` says
 * otherwise; a `CastError` if an id is not valid for the schema.
 *
 * @example
 * ```ts
 * const users = await findByIds(User, userIds); // UserDocument[]
 * ```
 *
 * @category Finding documents
 */
export function findByIds<TModel extends AnyModel>(
  model: TModel,
  ids: Iterable<IdLike>,
  options?: FindByIdsOptions,
): Promise<HydratedDocOf<TModel>[]>;
/**
 * Like the model overload, but runs the given `find()` query, which can add filters (e.g. a
 * tenant), a projection, population or `lean()`: the documents have the type of its results, and
 * the ids excluded by its filter count as missing.
 *
 * @template TDoc - The type of the documents returned by the query.
 * @param query - A `find()` query, whose `_id` condition is replaced by the ids.
 * @param ids - The ids of the documents.
 * @param options - Options, e.g. how to handle missing documents.
 * @returns The documents, in the order of the ids.
 *
 * @example
 * ```ts
 * const projects = await findByIds(Project.find({ organizationId }).lean(), projectIds);
 * ```
 */
export function findByIds<TDoc extends object>(
  query: QueryWithHelpers<TDoc[], any>,
  ids: Iterable<IdLike>,
  options?: FindByIdsOptions,
): Promise<TDoc[]>;
export async function findByIds(
  modelOrQuery: AnyModel | Query<unknown[], unknown>,
  ids: Iterable<IdLike>,
  options: FindByIdsOptions = {},
): Promise<unknown[]> {
  const { onMissing = 'throw' } = options;
  if (modelOrQuery instanceof Query) {
    const op = getQueryOp(modelOrQuery);
    if (op !== 'find') {
      throw new Error(`findByIds() needs a find() query, got ${op}()`);
    }
  }
  const model = modelOrQuery instanceof Query ? modelOrQuery.model : modelOrQuery;
  const normalize = createIdKeyNormalizer(model.schema, '_id');

  const requestedIds: string[] = [];
  const seen = new Set<string>();
  [...ids].forEach((value) => {
    if (value == null) {
      return;
    }
    const id = idToString(value);
    if (id === undefined) {
      throw new TypeError(`findByIds(): expected an id or a document with an _id, got ${typeof value}`);
    }
    const key = normalize(id);
    if (!seen.has(key)) {
      seen.add(key);
      requestedIds.push(key);
    }
  });
  if (requestedIds.length === 0) {
    return [];
  }

  const query = modelOrQuery instanceof Query ? modelOrQuery : model.find();
  const docs: unknown[] = await query.where('_id').in(requestedIds);
  const docsById = new Map<string, unknown>();
  docs.forEach((doc) => {
    const id = idToString((doc as { _id?: unknown } | null)?._id);
    if (id === undefined) {
      throw new Error('findByIds(): found a document without _id, make sure the projection does not exclude it');
    }
    docsById.set(normalize(id), doc);
  });

  const missingIds = requestedIds.filter((id) => !docsById.has(id));
  if (missingIds.length > 0 && onMissing !== 'ignore') {
    throw typeof onMissing === 'function'
      ? onMissing(missingIds)
      : new DocumentsNotFoundError(model.modelName, missingIds);
  }
  return requestedIds.filter((id) => docsById.has(id)).map((id) => docsById.get(id));
}
