/**
 * Type tests for the DataLoader factories (`mongoose-utility-kit/dataloader`).
 *
 * Checked by `tsc --noEmit` (`yarn typecheck`), never executed.
 */
import DataLoader from 'dataloader';
import { expectTypeOf } from 'expect-type';
import { Types } from 'mongoose';
import {
  createByFieldLoader,
  createByIdLoader,
  createManyByFieldLoader,
  LoaderKey,
  loadPopulated,
} from '../../src/dataloader';
import Comment from '../initializers/models/comment';
import Customer, { CustomerInstance } from '../initializers/models/customer';
import User, { UserHydratedDocument } from '../initializers/models/user';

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

export default dataLoaderTypes;
