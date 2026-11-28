import { Schema, SchemaType, Types } from 'mongoose';

/**
 * Checks whether a value is a BSON value (ObjectId, UUID, Binary, Decimal128, ...).
 *
 * Like Mongoose, it relies on `_bsontype` rather than `instanceof`, so that it also recognizes
 * values created by another copy of `bson` (e.g. a different version nested in node_modules).
 *
 * @param value - The value to check.
 * @returns `true` if the value is a BSON value.
 */
const isBsonValue = (value: unknown): value is { _bsontype: string } => typeof value === 'object'
  && value !== null
  && typeof (value as { _bsontype?: unknown })._bsontype === 'string';

/**
 * Checks whether a value is an ObjectId, including one created by another copy of `bson`, which
 * fails `instanceof Types.ObjectId`.
 *
 * @param value - The value to check.
 * @returns `true` if the value is an ObjectId.
 */
export const isObjectId = (value: unknown): value is Types.ObjectId => (
  value instanceof Types.ObjectId || (isBsonValue(value) && value._bsontype === 'ObjectId')
);

/**
 * Converts a value to a `Types.ObjectId` of the `bson` copy used by Mongoose.
 *
 * - An ObjectId of this copy of `bson` is returned as is, one of another copy is converted.
 * - A string must be a 24-character hex string.
 * - An object with an `_id` is converted through its `_id`.
 *
 * @param value - The value to convert.
 * @returns The ObjectId.
 * @throws {Error} If the value cannot be converted, instead of generating a new ObjectId as
 * `new Types.ObjectId(value)` does for `null`, `undefined` and numbers.
 */
export const convertToObjectId = (value: unknown): Types.ObjectId => {
  if (value instanceof Types.ObjectId) {
    return value;
  }
  if (isObjectId(value)) {
    return new Types.ObjectId(value.toHexString());
  }
  if (typeof value === 'string') {
    return new Types.ObjectId(value);
  }
  if (typeof value === 'object' && value !== null && '_id' in value) {
    return convertToObjectId(value._id);
  }
  throw new Error(`Cannot convert ${value === null ? 'null' : typeof value} to an ObjectId`);
};

/**
 * Converts a raw id (ObjectId, string, number, other BSON values such as UUID) to a string.
 *
 * @param value - The value to convert.
 * @returns The id as a string, or `undefined` if the value is not a raw id.
 */
const rawIdToString = (value: unknown): string | undefined => {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'bigint') {
    return String(value);
  }
  if (isObjectId(value)) {
    return value.toHexString();
  }
  if (isBsonValue(value)) {
    return String(value);
  }
  return undefined;
};

/**
 * Returns the id of a value as a string: the value itself if it is a raw id (ObjectId, string,
 * number, other BSON values), otherwise the `_id` of the document.
 *
 * @param value - A raw id or a document.
 * @returns The id as a string, or `undefined` if it cannot be determined (`null`, `undefined`, an
 * object without `_id` or with a `null`/`undefined` `_id`).
 */
export const idToString = (value: unknown): string | undefined => {
  const rawId = rawIdToString(value);
  if (rawId !== undefined) {
    return rawId;
  }
  if (typeof value === 'object' && value !== null && '_id' in value && value._id != null) {
    return rawIdToString(value._id) ?? String(value._id);
  }
  return undefined;
};

const HEX_OBJECT_ID = /^[0-9a-f]{24}$/i;

/**
 * Checks whether a value is the hex string of an ObjectId: 24 hex characters, in any case.
 * Unlike `ObjectId.isValid()`, any other 12-character string is not accepted.
 *
 * @param value - The value to check.
 * @returns `true` if the value is a 24-character hex string.
 */
export const isObjectIdHexString = (value: unknown): value is string => (
  typeof value === 'string' && HEX_OBJECT_ID.test(value)
);

/**
 * Checks whether a schema path holds ObjectIds, directly or in an array.
 *
 * @param schema - The schema.
 * @param path - The path.
 * @returns `true` if the path is an ObjectId or an array of ObjectIds.
 */
const isObjectIdPath = (schema: Schema, path: string): boolean => {
  const type = schema.path(path) as
    | (SchemaType & { embeddedSchemaType?: SchemaType; caster?: SchemaType })
    | undefined;
  if (!type) {
    return false;
  }
  // The type of the items of an array: `embeddedSchemaType` in Mongoose 9, `caster` in Mongoose 8
  const itemType = type.embeddedSchemaType ?? type.caster;
  return type.instance === 'ObjectId' || (type.instance === 'Array' && itemType?.instance === 'ObjectId');
};

/**
 * Returns a function that normalizes the ids of a schema path converted to strings, so that they
 * can be compared: on ObjectId paths, hex strings are lowercased (`new ObjectId(...)` accepts
 * both cases, `toHexString()` returns lowercase).
 *
 * @param schema - The schema.
 * @param path - The path that holds the ids, e.g. `_id`.
 * @returns The normalizing function.
 */
export const createIdKeyNormalizer = (schema: Schema, path: string): (key: string) => string => (
  isObjectIdPath(schema, path)
    ? (key) => (HEX_OBJECT_ID.test(key) ? key.toLowerCase() : key)
    : (key) => key
);

/**
 * Checks whether a value can be the id of a reference that is not populated: a raw id or a BSON
 * value.
 *
 * @param value - The value to check.
 * @returns `true` if the value is a raw id.
 */
export const isRawId = (value: unknown): boolean => typeof value === 'string'
  || typeof value === 'number'
  || typeof value === 'bigint'
  || isBsonValue(value);
