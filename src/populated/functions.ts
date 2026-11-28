import {
  Document,
  Model,
  PopulatedDoc,
  Types,
} from 'mongoose';
import { AnyModel, HydratedDocOf, IdLike } from '../types';
import {
  convertToObjectId,
  idToString,
  isObjectId,
  isRawId,
} from './ids';

/**
 * Normalizes an id before passing it to Mongoose: an ObjectId created by another copy of `bson`
 * is converted, because the `bson` serializer rejects BSON values of a different version.
 *
 * @param value - The id.
 * @returns The id, ready to be cast by Mongoose according to the schema.
 */
const normalizeId = (value: unknown): unknown => (
  isObjectId(value) ? convertToObjectId(value) : value
);

/**
 * Option of the functions that read the id of a reference, for optional references.
 *
 * @category Ids
 */
export interface OptionalReferenceOptions {
  /**
   * `true`: `null` and `undefined` (an optional reference that is not set) give `undefined`
   * instead of an error. Values that are not ids still throw.
   */
  optional: true;
}

/**
 * Extracts the ID from a field that may or may not be populated.
 *
 * If the value is a raw id (an `ObjectId`, also of another copy of `bson`, a string, a number), it
 * returns it as a string. If the value is a document (hydrated, lean or populated) with an `_id`,
 * it returns its `_id` as a string. Otherwise an exception is thrown.
 *
 * @template HydratedDocType - The type of the populated document, extending `Document`.
 * @param {PopulatedDoc<HydratedDocType>} populatedDocument
 * - The populated document or raw id from which to extract the ID.
 * @returns {string} The ID of the document as a string.
 * @throws {Error} - Throws an error if the value is `null`, `undefined` or has no `_id`.
 *
 * @category Ids
 */
export function getPopulatedDocumentId<HydratedDocType extends Document<any>>(
  populatedDocument: PopulatedDoc<HydratedDocType>,
): string;
/**
 * Extracts the ID from an optional reference, populated or not: `undefined` if it is not set.
 *
 * @template HydratedDocType - The type of the populated document, extending `Document`.
 * @param populatedDocument - The reference: a populated document, a raw id, `null` or `undefined`.
 * @param options - `{ optional: true }`.
 * @returns The ID as a string, or `undefined` for `null` and `undefined`.
 * @throws {Error} If the value is neither an ID nor a document with an `_id`.
 *
 * @example
 * ```ts
 * // string | undefined
 * const managerId = getPopulatedDocumentId(user.manager, { optional: true });
 * ```
 */
export function getPopulatedDocumentId<HydratedDocType extends Document<any>>(
  populatedDocument: PopulatedDoc<HydratedDocType> | null,
  options: OptionalReferenceOptions,
): string | undefined;
export function getPopulatedDocumentId(
  populatedDocument: unknown,
  options?: OptionalReferenceOptions,
): string | undefined {
  if (populatedDocument == null && options?.optional) {
    return undefined;
  }
  const result = idToString(populatedDocument);
  if (result === undefined) {
    throw new Error(`Expected a populated document or ObjectId, got: ${typeof populatedDocument}`);
  }
  return result;
}

/**
 * Finds a Mongoose document by its ID or returns the provided instance.
 *
 * If the provided value is an instance of the specified Mongoose model, it returns that instance.
 * Otherwise, it finds the document by its ID with `findById`, which casts the ID according to the
 * schema. If the document is not found, or the ID is `null` or `undefined`, it throws an error,
 * which can be customized through the `err` parameter.
 *
 * @template HydratedDocType - The type of the hydrated document, extending `Document`.
 * @param docOrId
 * - The document instance or its ID (ObjectId, string, or the type of the document's `_id`).
 * `null` and `undefined`, e.g. from a `PopulatedDoc` field, are treated as not found.
 * @param {Model<any, any, any, any, HydratedDocType>} MongooseModel
 * - The Mongoose model used to query the database.
 * @param {Error | (() => Error)} [err]
 * - Optional error or a function that returns an error to throw if the document is not found.
 * @returns {Promise<HydratedDocType>} A promise that resolves to the hydrated document instance.
 * @throws {Error} - Throws an error if the document is not found and no custom error is provided,
 * a `CastError` if the ID is not valid for the schema.
 *
 * @category Finding documents
 */
export const findOrReturnInstance = async <HydratedDocType extends Document<any>>(
  docOrId: HydratedDocType | HydratedDocType['_id'] | Types.ObjectId | string | null | undefined,
  MongooseModel: Model<any, any, any, any, HydratedDocType>,
  err?: Error | (() => Error),
): Promise<HydratedDocType> => {
  if (docOrId instanceof MongooseModel) {
    return docOrId as HydratedDocType;
  }

  const result = await MongooseModel
    .findById(normalizeId(docOrId))
    .orFail(err);
  return result;
};

/**
 * Finds multiple Mongoose documents by their IDs or returns the provided instances.
 *
 * It returns the provided instances of the specified Mongoose model, followed by the documents
 * found with a single `$in` query for the remaining IDs. `null` and `undefined` values are skipped.
 * The IDs are cast by Mongoose according to the schema, so string IDs work with any `_id` type.
 *
 * @template HydratedDocType - The type of the hydrated documents, extending `Document`.
 * @param docOrIds
 * - An array (also readonly) of document instances, IDs, `null` or `undefined`, e.g. a field of
 * `PopulatedDoc` references.
 * @param {Model<any, any, any, any, HydratedDocType>} MongooseModel
 * - The Mongoose model used to query the database.
 * @returns {Promise<HydratedDocType[]>}
 * A promise that resolves to an array of hydrated document instances.
 * @throws {Error} - A `CastError` if an ID is not valid for the schema.
 *
 * @category Finding documents
 */
export const findOrReturnManyInstances = async <HydratedDocType extends Document<any>>(
  docOrIds: ReadonlyArray<
    HydratedDocType | HydratedDocType['_id'] | Types.ObjectId | string | null | undefined
  >,
  MongooseModel: Model<any, any, any, any, HydratedDocType>,
): Promise<HydratedDocType[]> => {
  const result: HydratedDocType[] = [];
  const ids: unknown[] = [];
  docOrIds.forEach((docOrId) => {
    if (docOrId == null) {
      return;
    }
    if (docOrId instanceof MongooseModel) {
      result.push(docOrId as HydratedDocType);
    }
    else {
      ids.push(normalizeId(docOrId));
    }
  });
  if (ids.length > 0) {
    const docs = await MongooseModel.find({
      _id: {
        $in: ids,
      },
    });
    result.push(...docs);
  }
  return result;
};

/**
 * Type guard that checks if a potentially populated Mongoose field
 * is actually a populated document rather than a raw ID.
 *
 * This is useful for narrowing the type of a `PopulatedDoc<HydratedDocType>`
 * field after conditionally populating a query.
 *
 * Without a model, any object with an `_id` or an `id` counts as populated, including a lean
 * document. With a model, the value must be one of its hydrated documents (`instanceof`, which
 * also accepts the documents of its discriminators).
 *
 * @template HydratedDocType - The type of the populated document, extending `Document`.
 * @param {PopulatedDoc<HydratedDocType>} value
 * - The value to check, which may be either a populated document or a raw ID (an ObjectId, also of
 * another copy of `bson`, a string, a number).
 * @returns {value is HydratedDocType} `true` if the value is a populated document.
 *
 * @category Populated references
 */
export function isPopulated<HydratedDocType extends Document<any>>(
  value: PopulatedDoc<HydratedDocType>,
): value is HydratedDocType;
/**
 * Type guard that checks if a value is a hydrated document of the given model, e.g. a populated
 * reference: lean documents and raw IDs are not.
 *
 * @template TModel - The type of the model.
 * @param value - The value to check, e.g. a `PopulatedDoc` field.
 * @param model - The model whose documents are expected.
 * @returns `true` if the value is a document of the model (`instanceof`).
 */
export function isPopulated<TModel extends AnyModel>(
  value: unknown,
  model: TModel,
): value is HydratedDocOf<TModel>;
export function isPopulated(value: unknown, model?: AnyModel): boolean {
  if (model !== undefined) {
    return value instanceof model;
  }
  return value != null
    && typeof value === 'object'
    && !isRawId(value)
    && ('_id' in value || 'id' in value);
}

/**
 * Converts a string, ObjectId, or Document to a `Types.ObjectId`.
 *
 * If the value is already an `ObjectId`, it is returned as-is (an `ObjectId` created by another
 * copy of `bson` is converted). If the value is a string, a new `Types.ObjectId` is constructed
 * from it. If the value is a Document, its `_id` is converted.
 *
 * @param {string | Types.ObjectId | Document} value - The value to convert.
 * @returns {Types.ObjectId} The resulting ObjectId.
 * @throws {Error} If the string is not a valid 24-character hex string, or if the value is
 * `null`, `undefined`, a document without `_id` or anything else that is not an ID: a new
 * ObjectId is never generated.
 *
 * @category Ids
 */
export const toObjectId = (
  value: string | Types.ObjectId | Document,
): Types.ObjectId => convertToObjectId(value);

/**
 * Compares two values by their underlying MongoDB document ID.
 *
 * Each value can be a raw ID (string, `ObjectId`, number), a `Document`, a lean document or a
 * `PopulatedDoc`. Returns `false` if either ID cannot be determined: `null`, `undefined`, or a
 * document without `_id`.
 *
 * @param a - The first value to compare.
 * @param b - The second value to compare.
 * @returns {boolean} `true` if both values resolve to the same ID string.
 *
 * @category Ids
 */
export const areIdsEqual = (a: IdLike, b: IdLike): boolean => {
  const idA = idToString(a);
  const idB = idToString(b);
  return idA !== undefined && idA === idB;
};

/**
 * Asserts that a potentially populated Mongoose field is actually a populated document.
 *
 * This is the assertion counterpart of `isPopulated`. If the value is not populated,
 * an error is thrown. Otherwise, the value is returned with its type narrowed to
 * `HydratedDocType`.
 *
 * @template HydratedDocType - The type of the populated document, extending `Document`.
 * @param {PopulatedDoc<HydratedDocType>} value
 * - The value to check, which may be either a populated document or a raw ID.
 * @returns {HydratedDocType} The populated document.
 * @throws {Error} If the value is not a populated document.
 *
 * @category Populated references
 */
export function ensurePopulated<HydratedDocType extends Document<any>>(
  value: PopulatedDoc<HydratedDocType>,
): HydratedDocType;
/**
 * Asserts that a value is a hydrated document of the given model, e.g. a populated reference:
 * lean documents and raw IDs are not.
 *
 * @template TModel - The type of the model.
 * @param value - The value to check, e.g. a `PopulatedDoc` field.
 * @param model - The model whose documents are expected.
 * @returns The value, with its type narrowed to the model's hydrated document.
 * @throws {Error} If the value is not a document of the model.
 */
export function ensurePopulated<TModel extends AnyModel>(
  value: unknown,
  model: TModel,
): HydratedDocOf<TModel>;
export function ensurePopulated(value: unknown, model?: AnyModel): unknown {
  const populated = model === undefined
    ? isPopulated(value as PopulatedDoc<Document>)
    : isPopulated(value, model);
  if (populated) {
    return value;
  }
  const expected = model === undefined ? 'a populated document' : `a ${model.modelName} document`;
  throw new Error(`Expected ${expected}, got: ${typeof value}`);
}
