import { idToString } from '../populated/ids';
import { DocumentGroupKey, DocumentKey } from './keys';

type Helper = 'toMap' | 'toRecords' | 'toGroupedMap';

/**
 * Query operations whose result can be keyed by `_id`: `find()` resolves to an array of documents,
 * `findOne()` (and `findById()`, which calls it) to a document or `null`.
 *
 * `findOneAndUpdate()`, `findOneAndReplace()` and `findOneAndDelete()` are left out on purpose:
 * Mongoose calls their transforms twice, first with the raw driver result and then with the
 * hydrated document, so a transform that changes the result type cannot work on them
 * (https://github.com/Automattic/mongoose/issues/16770).
 */
const SUPPORTED_OPS: ReadonlySet<string> = new Set(['find', 'findOne']);

/**
 * @throws {Error} If the query is not a `find()`, `findOne()` or `findById()` query.
 */
const assertSupportedOp = (helper: Helper, op: string | undefined): void => {
  if (op === undefined || !SUPPORTED_OPS.has(op)) {
    throw new Error(`${helper}() supports only find(), findOne() and findById() queries, got ${op}()`);
  }
};

/**
 * @throws {TypeError} If the key is neither a path nor a function.
 */
export const assertKey = (helper: Helper, key: unknown, required: boolean): void => {
  if (key === undefined && !required) {
    return;
  }
  if (typeof key !== 'string' && typeof key !== 'function') {
    throw new TypeError(`${helper}(): the key must be a path or a function, got ${typeof key}`);
  }
};

const toDocuments = <TDoc>(result: TDoc[] | TDoc | null | undefined): TDoc[] => {
  if (result == null) {
    return [];
  }
  return Array.isArray(result) ? result : [result];
};

const readKey = (doc: unknown, key: string | ((doc: any) => unknown)): unknown => (
  typeof key === 'function' ? key(doc) : (doc as Record<string, unknown>)[key]
);

/**
 * Returns the entries `[key, document]` of a query result. Without a key, documents are keyed by
 * their `_id` converted to a string; with a key, by the id it resolves to (see `DocumentKey`),
 * leaving out the documents whose key is `null` or `undefined`.
 *
 * @param helper - The name of the query helper, used in the error messages.
 * @param op - The operation of the query (`query.op`), read when the query is executed.
 * @param result - The result of the query: an array of documents, a document or `null`.
 * @param key - How to key the documents; their `_id` by default.
 * @returns The entries of the documents in the order of the result; none for `null`.
 * @throws {Error} If the query is not a `find()`, `findOne()` or `findById()` query.
 * @throws {Error} Without a key, if a document has no `_id`, e.g. because the projection
 * excludes it.
 */
export const getDocumentEntries = <TDoc>(
  helper: 'toMap' | 'toRecords',
  op: string | undefined,
  result: TDoc[] | TDoc | null | undefined,
  key?: DocumentKey<TDoc>,
): [string, TDoc][] => {
  assertSupportedOp(helper, op);
  const entries: [string, TDoc][] = [];
  toDocuments(result).forEach((doc) => {
    if (key === undefined) {
      const id = (doc as { _id?: unknown } | null | undefined)?._id;
      if (id == null) {
        throw new Error(`${helper}(): found a document without _id, make sure the projection does not exclude it`);
      }
      entries.push([String(id), doc]);
      return;
    }
    const docKey = idToString(readKey(doc, key));
    if (docKey !== undefined) {
      entries.push([docKey, doc]);
    }
  });
  return entries;
};

/**
 * Groups the documents of a query result by the ids their key resolves to (see
 * `DocumentGroupKey`): a document whose key is an array is added to the group of each element,
 * once; documents whose key is `null` or `undefined` are left out.
 *
 * @param op - The operation of the query (`query.op`), read when the query is executed.
 * @param result - The result of the query: an array of documents, a document or `null`.
 * @param key - How to group the documents.
 * @param keys - Keys whose groups are created in advance, in this order, even if empty.
 * @returns The groups, in the order of `keys` and then of the first document of each group.
 * @throws {Error} If the query is not a `find()`, `findOne()` or `findById()` query.
 */
export const groupDocuments = <TDoc>(
  op: string | undefined,
  result: TDoc[] | TDoc | null | undefined,
  key: DocumentGroupKey<TDoc>,
  keys?: Iterable<unknown>,
): Map<string, TDoc[]> => {
  assertSupportedOp('toGroupedMap', op);
  const groups = new Map<string, TDoc[]>();
  [...(keys ?? [])].forEach((value) => {
    const groupKey = idToString(value);
    if (groupKey !== undefined && !groups.has(groupKey)) {
      groups.set(groupKey, []);
    }
  });
  toDocuments(result).forEach((doc) => {
    const value = readKey(doc, key);
    const docKeys = new Set((Array.isArray(value) ? value : [value]).map(idToString));
    docKeys.forEach((groupKey) => {
      if (groupKey === undefined) {
        return;
      }
      const group = groups.get(groupKey);
      if (group) {
        group.push(doc);
      }
      else {
        groups.set(groupKey, [doc]);
      }
    });
  });
  return groups;
};

/**
 * Reads the operation of a query (`find`, `findOne`, ...), which Mongoose's types do not declare.
 *
 * @param query - The query.
 * @returns The operation, or `undefined` if none has been set yet.
 */
export const getQueryOp = (query: object): string | undefined => (query as { op?: string }).op;
