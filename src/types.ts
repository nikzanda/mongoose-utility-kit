import { Model, Types } from 'mongoose';

/**
 * Any Mongoose model, whatever its document types: for functions that accept every model.
 *
 * @example
 * ```ts
 * const countAll = (models: AnyModel[]) => Promise.all(models.map((m) => m.countDocuments()));
 * ```
 *
 * @category Types
 */
export type AnyModel = Model<any, any, any, any, any>;

/**
 * The hydrated document type of a model, as declared in its 5th type parameter.
 *
 * @template TModel - The type of the model, e.g. `typeof User`.
 *
 * @example
 * ```ts
 * type UserDocument = HydratedDocOf<typeof User>; // HydratedDocument<IUser>
 * ```
 *
 * @category Types
 */
export type HydratedDocOf<TModel> = TModel extends Model<any, any, any, any, infer THydratedDocType>
  ? THydratedDocType
  : never;

/**
 * The raw document type of a model, as declared in its 1st type parameter.
 *
 * @template TModel - The type of the model, e.g. `typeof User`.
 *
 * @example
 * ```ts
 * type UserFields = RawDocOf<typeof User>; // IUser
 * ```
 *
 * @category Types
 */
export type RawDocOf<TModel> = TModel extends Model<infer TRawDocType, any, any, any, any>
  ? TRawDocType
  : never;

/**
 * A value that identifies a document: a raw id (ObjectId, string, number), a document or any
 * object with an `_id` (hydrated, lean, populated reference), `null` or `undefined`.
 *
 * @category Ids
 */
export type IdLike =
  | string
  | number
  | bigint
  | Types.ObjectId
  | { _id?: unknown }
  | null
  | undefined;
