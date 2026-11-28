import { Types } from 'mongoose';
import { IdLike } from '../types';
import { OptionalReferenceOptions } from './functions';
import {
  convertToObjectId,
  idToString,
  isObjectId,
  isObjectIdHexString,
} from './ids';

/**
 * A value that can be converted to an ObjectId: an ObjectId, its hex string, or a document or
 * reference whose `_id` is one.
 *
 * @category Ids
 */
export type ObjectIdLike = Types.ObjectId | string | { _id?: unknown };

const describe = (value: unknown): string => (value === null ? 'null' : typeof value);

/**
 * Returns the ObjectId of a field that may or may not be populated: the ObjectId itself, or the
 * `_id` of the populated document (hydrated or lean). An ObjectId created by another copy of
 * `bson` is converted.
 *
 * @param value - The reference: an ObjectId, its hex string or a document with an ObjectId `_id`.
 * @returns The ObjectId.
 * @throws {Error} If the value is `null`, `undefined`, or not convertible to an ObjectId (e.g. a
 * number, or a document whose `_id` is not an ObjectId).
 *
 * @example
 * ```ts
 * // Instead of: comment.user instanceof Types.ObjectId ? comment.user : comment.user._id
 * const authorId = getPopulatedObjectId(comment.user); // Types.ObjectId
 * ```
 *
 * @category Ids
 */
export function getPopulatedObjectId(value: ObjectIdLike | null | undefined): Types.ObjectId;
/**
 * Returns the ObjectId of an optional reference, populated or not: `undefined` if it is not set.
 *
 * @param value - The reference: an ObjectId, its hex string, a document, `null` or `undefined`.
 * @param options - `{ optional: true }`.
 * @returns The ObjectId, or `undefined` for `null` and `undefined`.
 * @throws {Error} If the value is set but not convertible to an ObjectId.
 */
export function getPopulatedObjectId(
  value: ObjectIdLike | null | undefined,
  options: OptionalReferenceOptions,
): Types.ObjectId | undefined;
export function getPopulatedObjectId(
  value: ObjectIdLike | null | undefined,
  options?: OptionalReferenceOptions,
): Types.ObjectId | undefined {
  if (value == null) {
    if (options?.optional) {
      return undefined;
    }
    throw new Error(`Expected a populated document or ObjectId, got: ${describe(value)}`);
  }
  return convertToObjectId(value);
}

/**
 * Converts a list of values to ObjectIds, e.g. the ids of an aggregation `$match`, where Mongoose
 * does not cast strings.
 *
 * @param values - ObjectIds, hex strings, or documents and references with an ObjectId `_id`.
 * @returns The ObjectIds, in the same order.
 * @throws {Error} If a value cannot be converted, naming its index; a new ObjectId is never
 * generated.
 *
 * @example
 * ```ts
 * Comment.aggregate([{ $match: { user: { $in: toObjectIds(userIds) } } }]);
 * ```
 *
 * @category Ids
 */
export const toObjectIds = (values: Iterable<ObjectIdLike>): Types.ObjectId[] => (
  [...values].map((value, index) => {
    try {
      return convertToObjectId(value);
    }
    catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Cannot convert the value at index ${index} to an ObjectId: ${reason}`, {
        cause: error,
      });
    }
  })
);

/**
 * Parses a value into an ObjectId without throwing, e.g. an id from user input.
 *
 * @param value - Any value.
 * @returns The ObjectId for an ObjectId (one of another copy of `bson` is converted) or a
 * 24-character hex string, in any case; `undefined` for anything else, including the 12-character
 * strings that `ObjectId.isValid()` accepts.
 *
 * @example
 * ```ts
 * const id = parseObjectId(req.params.id);
 * if (!id) throw new Error('Invalid id');
 * ```
 *
 * @category Ids
 */
export const parseObjectId = (value: unknown): Types.ObjectId | undefined => {
  if (isObjectId(value)) {
    return convertToObjectId(value);
  }
  if (isObjectIdHexString(value)) {
    return new Types.ObjectId(value);
  }
  return undefined;
};

/**
 * Returns the id of a value as a string, for the functions that compare ids.
 *
 * @throws {TypeError} If the value is set but is neither an id nor a document with an `_id`.
 */
const requireIdString = (helper: string, value: IdLike): string | undefined => {
  if (value == null) {
    return undefined;
  }
  const id = idToString(value);
  if (id === undefined) {
    throw new TypeError(`${helper}(): expected an id or a document with an _id, got ${describe(value)}`);
  }
  return id;
};

/**
 * Collects the ids of values into a `Set` of strings, to check membership quickly (instead of
 * comparing every pair with `areIdsEqual()`).
 *
 * @param values - Raw ids (ObjectId, string, number), documents or references; `null` and
 * `undefined` are skipped.
 * @returns The distinct ids as strings (ObjectIds as lowercase hex strings).
 * @throws {TypeError} If a value is neither an id nor a document with an `_id`.
 *
 * @example
 * ```ts
 * const authorIds = toIdSet(comments.map((comment) => comment.user));
 * const silentUsers = users.filter((user) => !authorIds.has(user.id));
 * ```
 *
 * @category Ids
 */
export const toIdSet = (values: Iterable<IdLike>): Set<string> => {
  const result = new Set<string>();
  [...values].forEach((value) => {
    const id = requireIdString('toIdSet', value);
    if (id !== undefined) {
      result.add(id);
    }
  });
  return result;
};

const findFirstById = <TItem>(
  helper: string,
  items: Iterable<TItem>,
  id: IdLike,
  getId: (item: TItem) => IdLike,
): { found: boolean; item?: TItem } => {
  const target = requireIdString(helper, id);
  if (target === undefined) {
    return { found: false };
  }
  // A plain loop: it stops at the first match, also on iterables that are not arrays
  // eslint-disable-next-line no-restricted-syntax
  for (const item of items) {
    if (idToString(getId(item)) === target) {
      return { found: true, item };
    }
  }
  return { found: false };
};

const identity = <T>(item: T): T => item;

/**
 * Checks whether a list contains a value with the given id, like `areIdsEqual()` on each item.
 *
 * @param items - The items: raw ids, documents or references (or anything, with `getId`).
 * @param id - The id to look for: a raw id, a document or a reference; `null` and `undefined`
 * are never found.
 * @returns `true` if an item has the same id.
 *
 * @example
 * ```ts
 * if (includesId(customer.projects, project)) { ... }
 * ```
 *
 * @category Ids
 */
export function includesId(items: Iterable<IdLike>, id: IdLike): boolean;
/**
 * Checks whether a list contains an item whose id, read by `getId`, is the given id.
 *
 * @example
 * ```ts
 * if (includesId(project.members, userId, (member) => member.user)) { ... }
 * ```
 */
export function includesId<TItem>(
  items: Iterable<TItem>,
  id: IdLike,
  getId: (item: TItem) => IdLike,
): boolean;
export function includesId(
  items: Iterable<unknown>,
  id: IdLike,
  getId: (item: unknown) => IdLike = identity as (item: unknown) => IdLike,
): boolean {
  return findFirstById('includesId', items, id, getId).found;
}

/**
 * Returns the first item of a list with the given id, like `areIdsEqual()` on each item.
 *
 * @param items - The items: raw ids, documents or references (or anything, with `getId`).
 * @param id - The id to look for: a raw id, a document or a reference; `null` and `undefined`
 * are never found.
 * @returns The first item with the same id, or `undefined`.
 *
 * @category Ids
 */
export function findItemById<TItem extends IdLike>(
  items: Iterable<TItem>,
  id: IdLike,
): TItem | undefined;
/**
 * Returns the first item of a list whose id, read by `getId`, is the given id.
 *
 * @example
 * ```ts
 * // Instead of: project.members.find((member) => member.user?._id.toString() === userId)
 * const membership = findItemById(project.members, userId, (member) => member.user);
 * ```
 */
export function findItemById<TItem>(
  items: Iterable<TItem>,
  id: IdLike,
  getId: (item: TItem) => IdLike,
): TItem | undefined;
export function findItemById(
  items: Iterable<unknown>,
  id: IdLike,
  getId: (item: unknown) => IdLike = identity as (item: unknown) => IdLike,
): unknown {
  return findFirstById('findItemById', items, id, getId).item;
}
