/**
 * DataLoader factories for Mongoose models.
 *
 * `dataloader` is an optional peer dependency: install it to use this entry point.
 *
 * @module mongoose-utility-kit/dataloader
 */
import DataLoader from 'dataloader';
import { Document, PopulatedDoc, Types } from 'mongoose';
import { getPopulatedDocumentId, isPopulated } from '../populated/functions';
import { createIdKeyNormalizer, idToString } from '../populated/ids';
import {
  AnyModel,
  HydratedDocOf,
  IdLike,
  RawDocOf,
} from '../types';

/**
 * A key of the loaders: a raw id or value. ObjectIds are cached by their hex string, so
 * `load(id)` and `load(id.toString())` share the same cache entry and batch slot.
 */
export type LoaderKey = string | number | Types.ObjectId;

/**
 * A path of the model's documents: the top-level paths of its raw document are suggested, any
 * other path (e.g. a nested one, `'address.city'`) is accepted too.
 */
export type LoaderPath<TModel> = (keyof RawDocOf<TModel> & string) | (string & {});

/**
 * Options shared by the loaders.
 */
export interface LoaderOptions {
  /**
   * Conditions added to every batch query, e.g. a tenant: `{ organizationId }`. Documents that do
   * not match them are treated as missing.
   */
  filter?: Record<string, unknown>;
  /**
   * Options passed to DataLoader (`cache`, `maxBatchSize`, `batchScheduleFn`, `cacheMap`,
   * `name`), except `cacheKeyFn`, which the loaders set to normalize the keys.
   */
  dataLoader?: Omit<DataLoader.Options<LoaderKey, unknown, string>, 'cacheKeyFn'>;
}

/**
 * Options of the loaders that return one document per key.
 */
export interface OneDocumentLoaderOptions extends LoaderOptions {
  /**
   * The error of a key without a document, e.g. `(id) => new Error('User not found')`: its
   * `load()` rejects with it. By default, `load()` resolves to `null`, as `findById()` does.
   */
  onMissing?: (key: string) => Error;
}

type BatchResult<TValue> = (TValue | Error)[];

/**
 * Returns the values of a path as an array: the elements of an array, otherwise the value.
 */
const valuesOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value]);

/**
 * Creates the function that converts a key to its cache key: a string, normalized like the ids
 * of the path (see `createIdKeyNormalizer`).
 */
const createCacheKeyFn = (model: AnyModel, path: string, loader: string) => {
  const normalize = createIdKeyNormalizer(model.schema, path);
  return (key: LoaderKey): string => {
    const id = idToString(key);
    if (id === undefined) {
      throw new TypeError(`${loader}(): expected a string, a number or an ObjectId key, got ${typeof key}`);
    }
    return normalize(id);
  };
};

/**
 * Finds the documents whose path matches one of the keys, with the loader's filter.
 */
const findByPath = (
  model: AnyModel,
  path: string,
  keys: string[],
  filter: Record<string, unknown> | undefined,
): Promise<Document[]> => {
  const condition = { [path]: { $in: [...new Set(keys)] } };
  return model.find(filter === undefined ? condition : { $and: [filter, condition] }).exec();
};

/**
 * Returns the normalized keys of a document's path, once each.
 */
const keysOf = (doc: Document, path: string, normalize: (key: string) => string): Set<string> => {
  const keys = new Set<string>();
  valuesOf(doc.get(path)).forEach((value) => {
    const key = idToString(value);
    if (key !== undefined) {
      keys.add(normalize(key));
    }
  });
  return keys;
};

const createOneDocumentLoader = (
  loader: string,
  model: AnyModel,
  path: string,
  { filter, dataLoader, onMissing }: OneDocumentLoaderOptions = {},
): DataLoader<LoaderKey, unknown, string> => {
  const normalize = createIdKeyNormalizer(model.schema, path);
  const cacheKeyFn = createCacheKeyFn(model, path, loader);
  return new DataLoader<LoaderKey, unknown, string>(async (keys): Promise<BatchResult<unknown>> => {
    const ids = keys.map(cacheKeyFn);
    const docs = await findByPath(model, path, ids, filter);
    const docsByKey = new Map<string, Document>();
    docs.forEach((doc) => {
      keysOf(doc, path, normalize).forEach((key) => {
        if (!docsByKey.has(key)) {
          docsByKey.set(key, doc);
        }
      });
    });
    return ids.map((id) => docsByKey.get(id) ?? (onMissing ? onMissing(id) : null));
  }, { ...dataLoader, cacheKeyFn });
};

/**
 * Creates a DataLoader that finds the documents of a model by `_id`, batching the keys of a tick
 * into a single `$in` query.
 *
 * @template TModel - The type of the model.
 * @param model - The model.
 * @param options - A filter added to every query, the DataLoader options.
 * @returns A loader that resolves each key to its hydrated document, or `null` if not found.
 *
 * @example
 * ```ts
 * const userLoader = createByIdLoader(User);
 * const user = await userLoader.load(userId); // UserDocument | null
 * ```
 */
export function createByIdLoader<TModel extends AnyModel>(
  model: TModel,
  options?: LoaderOptions & { onMissing?: undefined },
): DataLoader<LoaderKey, HydratedDocOf<TModel> | null, string>;
/**
 * Creates a DataLoader that finds the documents of a model by `_id`, batching the keys of a tick
 * into a single `$in` query; `load()` rejects with the error of `onMissing` if not found.
 *
 * @example
 * ```ts
 * const userLoader = createByIdLoader(User, { onMissing: () => new Error('User not found') });
 * const user = await userLoader.load(userId); // UserDocument
 * ```
 */
export function createByIdLoader<TModel extends AnyModel>(
  model: TModel,
  options: OneDocumentLoaderOptions & { onMissing: (key: string) => Error },
): DataLoader<LoaderKey, HydratedDocOf<TModel>, string>;
export function createByIdLoader(
  model: AnyModel,
  options?: OneDocumentLoaderOptions,
): DataLoader<LoaderKey, unknown, string> {
  return createOneDocumentLoader('createByIdLoader', model, '_id', options);
}

/**
 * Creates a DataLoader that finds the documents of a model by the value of a path, e.g. a unique
 * field or a one-to-one reference, batching the keys of a tick into a single `$in` query. If
 * several documents have the same value, the first one returned by the query wins.
 *
 * @template TModel - The type of the model.
 * @param model - The model.
 * @param path - The path whose value is the key, e.g. `'email'` or `'user'`; for an array, each
 * element is a key.
 * @param options - A filter added to every query, the DataLoader options.
 * @returns A loader that resolves each key to its hydrated document, or `null` if not found.
 *
 * @example
 * ```ts
 * const userByEmailLoader = createByFieldLoader(User, 'email');
 * const user = await userByEmailLoader.load('ada@example.com'); // UserDocument | null
 * ```
 */
export function createByFieldLoader<TModel extends AnyModel>(
  model: TModel,
  path: LoaderPath<TModel>,
  options?: LoaderOptions & { onMissing?: undefined },
): DataLoader<LoaderKey, HydratedDocOf<TModel> | null, string>;
/**
 * Like the other overload, but `load()` rejects with the error of `onMissing` if not found.
 */
export function createByFieldLoader<TModel extends AnyModel>(
  model: TModel,
  path: LoaderPath<TModel>,
  options: OneDocumentLoaderOptions & { onMissing: (key: string) => Error },
): DataLoader<LoaderKey, HydratedDocOf<TModel>, string>;
export function createByFieldLoader(
  model: AnyModel,
  path: string,
  options?: OneDocumentLoaderOptions,
): DataLoader<LoaderKey, unknown, string> {
  return createOneDocumentLoader('createByFieldLoader', model, path, options);
}

/**
 * Creates a DataLoader that finds, for each key, all the documents of a model whose path has
 * that value (one-to-many), e.g. the documents referencing a parent, batching the keys of a tick
 * into a single `$in` query. For an array path (e.g. an array of references), a document belongs
 * to the group of each element.
 *
 * @template TModel - The type of the model.
 * @param model - The model.
 * @param path - The path whose value is the key, e.g. `'project'` or `'projects'`.
 * @param options - A filter added to every query, the DataLoader options.
 * @returns A loader that resolves each key to its documents, in the query's order (the schema's
 * default sort, if any), or an empty array.
 *
 * @example
 * ```ts
 * const customersByProjectLoader = createManyByFieldLoader(Customer, 'projects');
 * const customers = await customersByProjectLoader.load(project._id); // CustomerDocument[]
 * ```
 */
export const createManyByFieldLoader = <TModel extends AnyModel>(
  model: TModel,
  path: LoaderPath<TModel>,
  { filter, dataLoader }: LoaderOptions = {},
): DataLoader<LoaderKey, HydratedDocOf<TModel>[], string> => {
  const normalize = createIdKeyNormalizer(model.schema, path);
  const cacheKeyFn = createCacheKeyFn(model, path, 'createManyByFieldLoader');
  return new DataLoader<LoaderKey, HydratedDocOf<TModel>[], string>(async (keys) => {
    const ids = keys.map(cacheKeyFn);
    const docs = await findByPath(model, path, ids, filter);
    const groups = new Map<string, HydratedDocOf<TModel>[]>();
    docs.forEach((doc) => {
      keysOf(doc, path, normalize).forEach((key) => {
        const group = groups.get(key);
        if (group) {
          group.push(doc as HydratedDocOf<TModel>);
        }
        else {
          groups.set(key, [doc as HydratedDocOf<TModel>]);
        }
      });
    });
    return ids.map((id) => groups.get(id) ?? []);
  }, {
    ...dataLoader,
    cacheKeyFn,
  } as DataLoader.Options<LoaderKey, HydratedDocOf<TModel>[], string>);
};

/**
 * Returns a reference that is already a hydrated document of the model, otherwise loads it with
 * the loader: the resolver of a `PopulatedDoc` field when the result must be the model's
 * hydrated document, e.g. a resolver whose return type is fixed by GraphQL codegen mappers.
 *
 * The value returned as it is passes `isPopulated(value, model)` (`instanceof`), so the result is
 * the model's hydrated document (`HydratedDocOf<TModel>`) or what the loader resolves to, whatever
 * the type of the reference's populated member, e.g. `Document<Types.ObjectId> & IProject`. A
 * lean document is not an instance of the model: it is loaded again by its id.
 *
 * @template TModel - The type of the model.
 * @template TValue - The value the loader resolves to.
 * @param value - The reference: a populated document, a lean document or a raw id.
 * @param loader - The loader of the referenced model, e.g. from `createByIdLoader()`.
 * @param model - The referenced model: only its hydrated documents count as populated.
 * @returns The populated document, or what the loader resolves to for its id.
 * @throws {Error} (rejects) If the value is `null`, `undefined` or not an id.
 *
 * @example
 * ```ts
 * interface IActivity {
 *   _id: Types.ObjectId;
 *   project?: PopulatedDoc<Document<Types.ObjectId> & IProject>;
 * }
 *
 * const resolvers = {
 *   Activity: {
 *     // ProjectDocument | null: a populated project is returned only if it is a Project document
 *     project: (
 *       activity: ActivityDocument,
 *       args: unknown,
 *       { loaders }: Context,
 *     ): Promise<ProjectDocument | null> => (
 *       activity.project ? loadPopulated(activity.project, loaders.project, Project) : null
 *     ),
 *   },
 * };
 * ```
 */
export function loadPopulated<TModel extends AnyModel, TValue>(
  value: IdLike,
  loader: { load: (key: string) => PromiseLike<TValue> },
  model: TModel,
): Promise<HydratedDocOf<TModel> | TValue>;
/**
 * Loads a raw id (string, number, ObjectId) with the loader: `loadPopulated()` for a value that
 * is never populated, which resolves to what the loader resolves to.
 *
 * @template TValue - The value the loader resolves to.
 * @param value - The raw id.
 * @param loader - The loader of the referenced model, e.g. from `createByIdLoader()`.
 * @param model - Not used for raw ids.
 * @returns What the loader resolves to for the id.
 */
export function loadPopulated<TValue>(
  value: LoaderKey,
  loader: { load: (key: string) => PromiseLike<TValue> },
  model?: AnyModel,
): Promise<TValue>;
/**
 * Returns a reference that is already populated, otherwise loads it with the loader: the usual
 * resolver of a `PopulatedDoc` field.
 *
 * @template HydratedDocType - The type of the populated document.
 * @template TValue - The value the loader resolves to.
 * @param value - The reference: a populated document or a raw id.
 * @param loader - The loader of the referenced model, e.g. from `createByIdLoader()`.
 * @param model - The referenced model: when given, only its hydrated documents count as
 * populated (see `isPopulated()`), so a lean document is loaded again. A model of a known type
 * selects the overload whose result is the model's hydrated document.
 * @returns The populated document, or what the loader resolves to for its id.
 * @throws {Error} (rejects) If the value is `null`, `undefined` or not an id.
 *
 * @example
 * ```ts
 * const resolvers = {
 *   Comment: {
 *     user: (comment, args, { loaders }) => loadPopulated(comment.user, loaders.user),
 *   },
 * };
 * ```
 */
export function loadPopulated<HydratedDocType extends Document<any>, TValue>(
  // Not `PopulatedDoc<HydratedDocType>`: a narrowed value (e.g. after `if (comment.user)`) is no
  // longer that alias, and TypeScript could not infer the document type from it
  value: HydratedDocType | LoaderKey | null | undefined,
  loader: { load: (key: string) => PromiseLike<TValue> },
  model?: AnyModel,
): Promise<HydratedDocType | TValue>;
export async function loadPopulated(
  value: unknown,
  loader: { load: (key: string) => PromiseLike<unknown> },
  model?: AnyModel,
): Promise<unknown> {
  const populated = model === undefined
    ? isPopulated(value as PopulatedDoc<Document>)
    : isPopulated(value, model);
  if (populated) {
    return value;
  }
  // Awaited here, so that an invalid value rejects instead of throwing synchronously
  return await loader.load(getPopulatedDocumentId(value as PopulatedDoc<Document>));
}
