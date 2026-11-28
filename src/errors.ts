import { Error as MongooseError } from 'mongoose';

/**
 * The runtime constructor of Mongoose's `DocumentNotFoundError`, which its type declarations do
 * not describe (they only inherit `MongooseError`'s).
 */
type DocumentNotFoundErrorConstructor = new (
  filter: unknown,
  modelName: string,
  numAffected: number,
  result: unknown,
) => InstanceType<typeof MongooseError.DocumentNotFoundError>;

const DocumentNotFoundError = MongooseError.DocumentNotFoundError as unknown as
  DocumentNotFoundErrorConstructor;

/**
 * Thrown when some of the requested documents are not found, e.g. by `findByIds()`.
 *
 * It extends Mongoose's `DocumentNotFoundError` (the error of `orFail()`, with its `name` and its
 * message, which `mongoose.Error.messages.DocumentNotFoundError` can customize), so the same
 * error handling applies, and it adds the model name and the missing ids.
 *
 * @category Finding documents
 */
// Named export, like every export of the package (re-exported by `src/index.ts`)
// eslint-disable-next-line import-x/prefer-default-export
export class DocumentsNotFoundError extends DocumentNotFoundError {
  /** The name of the model of the missing documents. */
  readonly modelName: string;

  /** The ids that were not found, as strings, in the order they were requested. */
  readonly missingIds: string[];

  /**
   * @param modelName - The name of the model of the missing documents.
   * @param missingIds - The ids that were not found.
   */
  constructor(modelName: string, missingIds: string[]) {
    super({ _id: { $in: missingIds } }, modelName, 0, null);
    this.modelName = modelName;
    this.missingIds = missingIds;
  }
}
