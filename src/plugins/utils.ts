/**
 * Query operations whose result can be keyed by `_id`: `find()` resolves to an array of documents,
 * `findOne()` (and `findById()`, which calls it) to a document or `null`.
 *
 * `findOneAndUpdate()`, `findOneAndReplace()` and `findOneAndDelete()` are left out on purpose:
 * Mongoose calls their transforms twice, first with the raw driver result and then with the
 * hydrated document, so a transform that changes the result type cannot work on them.
 */
const SUPPORTED_OPS: ReadonlySet<string> = new Set(['find', 'findOne']);

/**
 * Returns the entries `[id, document]` of a query result, where `id` is the document's `_id`
 * converted to a string.
 *
 * @param helper - The name of the query helper, used in the error messages.
 * @param op - The operation of the query (`query.op`), read when the query is executed.
 * @param result - The result of the query: an array of documents, a document or `null`.
 * @returns The entries of the documents in the order of the result; none for `null`.
 * @throws {Error} If the query is not a `find()`, `findOne()` or `findById()` query.
 * @throws {Error} If a document has no `_id`, e.g. because the projection excludes it.
 */
export const getDocumentEntries = <TDoc>(
  helper: 'toMap' | 'toRecords',
  op: string | undefined,
  result: TDoc[] | TDoc | null | undefined,
): [string, TDoc][] => {
  if (op === undefined || !SUPPORTED_OPS.has(op)) {
    throw new Error(`${helper}() supports only find(), findOne() and findById() queries, got ${op}()`);
  }
  if (result == null) {
    return [];
  }
  const docs = Array.isArray(result) ? result : [result];
  const entries = docs.map((doc): [string, TDoc] => {
    const id = (doc as { _id?: unknown } | null | undefined)?._id;
    if (id == null) {
      throw new Error(`${helper}(): found a document without _id, make sure the projection does not exclude it`);
    }
    return [String(id), doc];
  });
  return entries;
};

/**
 * Reads the operation of a query (`find`, `findOne`, ...), which Mongoose's types do not declare.
 *
 * @param query - The query.
 * @returns The operation, or `undefined` if none has been set yet.
 */
export const getQueryOp = (query: object): string | undefined => (query as { op?: string }).op;
