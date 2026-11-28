/**
 * Type tests for the DataLoader factories (`mongoose-utility-kit/dataloader`).
 *
 * Checked by `tsc --noEmit` (`yarn typecheck`), never executed.
 */
import DataLoader from 'dataloader';
import { expectTypeOf } from 'expect-type';
import { Document, PopulatedDoc, Types } from 'mongoose';
import {
  createByFieldLoader,
  createByIdLoader,
  createManyByFieldLoader,
  LoaderKey,
  loadPopulated,
} from '../../src/dataloader';
import Comment from '../initializers/models/comment';
import Customer, { CustomerInstance } from '../initializers/models/customer';
import User, { IUser, UserHydratedDocument } from '../initializers/models/user';

const dataLoaderTypes = async (id: Types.ObjectId) => {
  // By id: null for missing documents, unless onMissing turns them into errors
  const userLoader = createByIdLoader(User);
  expectTypeOf(userLoader)
    .toEqualTypeOf<DataLoader<LoaderKey, UserHydratedDocument | null, string>>();
  expectTypeOf(await userLoader.load(id)).toEqualTypeOf<UserHydratedDocument | null>();
  expectTypeOf(await userLoader.load('507f191e810c19729de860ea'))
    .toEqualTypeOf<UserHydratedDocument | null>();
  const strictUserLoader = createByIdLoader(User, { onMissing: () => new Error('Not found') });
  expectTypeOf(await strictUserLoader.load(id)).toEqualTypeOf<UserHydratedDocument>();

  // Assignable to a loader declared with string keys, as in an application's Loaders interface
  const declared: DataLoader<string, CustomerInstance | null> = createByIdLoader(Customer);
  expectTypeOf(declared).not.toBeAny();

  // By field: the top-level paths are suggested, other paths accepted
  expectTypeOf(await createByFieldLoader(User, 'email').load('a@b.c'))
    .toEqualTypeOf<UserHydratedDocument | null>();
  createByFieldLoader(User, 'address.city');
  expectTypeOf(await createManyByFieldLoader(Customer, 'tags').load('tag-a'))
    .toEqualTypeOf<CustomerInstance[]>();

  // loadPopulated(): the populated document or what the loader resolves to
  const comment = await Comment.findOne().orFail();
  expectTypeOf(await loadPopulated(comment.user, userLoader))
    .toEqualTypeOf<UserHydratedDocument | null>();
  expectTypeOf(await loadPopulated(comment.user, strictUserLoader))
    .toEqualTypeOf<UserHydratedDocument>();
  // A narrowed reference, no longer typed as PopulatedDoc
  if (comment.user) {
    expectTypeOf(await loadPopulated(comment.user, strictUserLoader))
      .toEqualTypeOf<UserHydratedDocument>();
  }
  // A raw id: what the loader resolves to
  expectTypeOf(await loadPopulated(id, userLoader)).toEqualTypeOf<UserHydratedDocument | null>();
  expectTypeOf(await loadPopulated('507f191e810c19729de860ea', strictUserLoader))
    .toEqualTypeOf<UserHydratedDocument>();

  // @ts-expect-error keys are ids, not documents
  userLoader.load(comment);
};

/**
 * `loadPopulated()` with the model: the value returned as it is passes `isPopulated(value, model)`,
 * so the result is the model's hydrated document or what the loader resolves to, whatever the type
 * of the reference's populated member.
 */
const loadPopulatedWithModelTypes = async (
  // The usual reference type: an ObjectId, or a document typed with the raw fields only (no
  // virtuals, no __v), which is not the model's hydrated document
  ref: PopulatedDoc<Document<Types.ObjectId> & IUser>,
  id: Types.ObjectId,
) => {
  const userLoader = createByIdLoader(User);
  const strictUserLoader = createByIdLoader(User, { onMissing: () => new Error('Not found') });

  // The fix: the model's hydrated document, not the populated member of the reference
  expectTypeOf(await loadPopulated(ref, userLoader, User))
    .toEqualTypeOf<UserHydratedDocument | null>();
  expectTypeOf(await loadPopulated(ref, strictUserLoader, User))
    .toEqualTypeOf<UserHydratedDocument>();
  // A narrowed optional reference, as in a resolver that returns null first
  const maybeRef = ref as PopulatedDoc<Document<Types.ObjectId> & IUser> | undefined;
  if (maybeRef) {
    expectTypeOf(await loadPopulated(maybeRef, userLoader, User))
      .toEqualTypeOf<UserHydratedDocument | null>();
  }
  // A reference typed with the hydrated document gives the same type
  const comment = await Comment.findOne().orFail();
  expectTypeOf(await loadPopulated(comment.user, userLoader, User))
    .toEqualTypeOf<UserHydratedDocument | null>();

  // Assignable to a return type fixed elsewhere, e.g. by GraphQL codegen mappers
  const resolveUser = (): Promise<UserHydratedDocument | null> => (
    loadPopulated(ref, userLoader, User)
  );
  expectTypeOf(resolveUser).returns.resolves.toEqualTypeOf<UserHydratedDocument | null>();

  // Raw ids and lean documents (not instances of the model, so loaded by id)
  expectTypeOf(await loadPopulated(id, userLoader, User))
    .toEqualTypeOf<UserHydratedDocument | null>();
  expectTypeOf(await loadPopulated('6500b854098a9c77e8b6fa2f', userLoader, User))
    .toEqualTypeOf<UserHydratedDocument | null>();
  const leanUser = await User.findOne().lean().orFail();
  expectTypeOf(await loadPopulated(leanUser, userLoader, User))
    .toEqualTypeOf<UserHydratedDocument | null>();

  // Without the model, unchanged: the populated member of the reference or the loader's value
  expectTypeOf(await loadPopulated(ref, userLoader))
    .toEqualTypeOf<(Document<Types.ObjectId> & IUser) | UserHydratedDocument | null>();
  expectTypeOf(await loadPopulated('6500b854098a9c77e8b6fa2f', userLoader))
    .toEqualTypeOf<UserHydratedDocument | null>();

  // @ts-expect-error a Date is not an id nor a document
  loadPopulated(new Date(), userLoader, User);
};

export { loadPopulatedWithModelTypes };

export default dataLoaderTypes;
