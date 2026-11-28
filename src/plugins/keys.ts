import { IdLike } from '../types';

/**
 * The top-level paths of a document whose values are assignable to `TValue`.
 */
type PathsWithValue<TDoc, TValue> = {
  [K in keyof TDoc & string]-?: TDoc[K] extends TValue ? K : never;
}[keyof TDoc & string];

/**
 * How to key a document in `toMap()` and `toRecords()`: one of its top-level paths whose value
 * is an id (string, number, ObjectId) or a reference (a populated document counts as its `_id`),
 * or a function returning such a value. Documents whose key is `null` or `undefined` are left out.
 *
 * @template TDoc - The type of the documents.
 *
 * @category Query plugins
 */
export type DocumentKey<TDoc> = PathsWithValue<TDoc, IdLike> | ((doc: TDoc) => IdLike);

/**
 * How to group a document in `toGroupedMap()`: like `DocumentKey`, but the value can also be an
 * array (e.g. an array of references): the document is added to the group of each element.
 *
 * @template TDoc - The type of the documents.
 *
 * @category Query plugins
 */
export type DocumentGroupKey<TDoc> =
  | PathsWithValue<TDoc, IdLike | readonly IdLike[]>
  | ((doc: TDoc) => IdLike | readonly IdLike[]);

/**
 * Options of `toGroupedMap()`.
 *
 * @category Query plugins
 */
export interface ToGroupedMapOptions {
  /**
   * Keys whose groups are created in advance, in this order, even when no document belongs to
   * them (e.g. the keys of a DataLoader batch). Documents with other keys are still grouped.
   */
  keys?: Iterable<IdLike>;
}
