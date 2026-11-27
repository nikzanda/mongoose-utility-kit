/**
 * Type tests for the functions working with ids and populated documents.
 *
 * Checked by `tsc --noEmit` (`yarn typecheck`), never executed.
 */
import { expectTypeOf } from 'expect-type';
import { Types } from 'mongoose';
import {
  areIdsEqual,
  ensurePopulated,
  findOrReturnInstance,
  findOrReturnManyInstances,
  getPopulatedDocumentId,
  isPopulated,
  toObjectId,
} from '../../src';
import Comment from '../initializers/models/comment';
import Customer from '../initializers/models/customer';
import Tag, { TagHydratedDocument } from '../initializers/models/tag';
import User, { UserHydratedDocument } from '../initializers/models/user';

const populatedTypes = async () => {
  const comment = await Comment.findOne().orFail();
  const customer = await Customer.findOne().orFail();
  const user = await User.findOne().orFail();

  // The README examples: a `PopulatedDoc` field (which includes `undefined`) is accepted
  expectTypeOf(await findOrReturnInstance(comment.user, User))
    .toEqualTypeOf<UserHydratedDocument>();
  expectTypeOf(await findOrReturnInstance(user._id.toString(), User))
    .toEqualTypeOf<UserHydratedDocument>();
  // References with string ids
  expectTypeOf(await findOrReturnInstance(customer.tags[0], Tag))
    .toEqualTypeOf<TagHydratedDocument>();

  // Arrays of `PopulatedDoc`, also readonly, and mixed ids
  expectTypeOf(await findOrReturnManyInstances(customer.tags, Tag))
    .toEqualTypeOf<TagHydratedDocument[]>();
  const readonlyTags: readonly (typeof customer.tags)[number][] = customer.tags;
  expectTypeOf(await findOrReturnManyInstances(readonlyTags, Tag))
    .toEqualTypeOf<TagHydratedDocument[]>();
  expectTypeOf(await findOrReturnManyInstances([comment.user, user._id.toString(), null], User))
    .toEqualTypeOf<UserHydratedDocument[]>();

  expectTypeOf(getPopulatedDocumentId(comment.user)).toEqualTypeOf<string>();
  expectTypeOf(getPopulatedDocumentId(customer.tags[0])).toEqualTypeOf<string>();

  if (isPopulated(comment.user)) {
    expectTypeOf(comment.user).toEqualTypeOf<UserHydratedDocument>();
  }
  expectTypeOf(ensurePopulated(comment.user)).toEqualTypeOf<UserHydratedDocument>();

  expectTypeOf(toObjectId('507f191e810c19729de860ea')).toEqualTypeOf<Types.ObjectId>();
  expectTypeOf(toObjectId(user)).toEqualTypeOf<Types.ObjectId>();

  expectTypeOf(areIdsEqual(comment.user, user)).toEqualTypeOf<boolean>();
  expectTypeOf(areIdsEqual(customer.tags[0], 'tag-a')).toEqualTypeOf<boolean>();
  expectTypeOf(areIdsEqual(user._id, null)).toEqualTypeOf<boolean>();
  const leanUser = await User.findOne().lean().orFail();
  expectTypeOf(areIdsEqual(leanUser, user)).toEqualTypeOf<boolean>();
  // @ts-expect-error a query is not an id: it must be awaited first
  areIdsEqual(user, User.findById(user._id));
  // @ts-expect-error a promise is not an id: it must be awaited first
  areIdsEqual(Promise.resolve(user), user);
};

export default populatedTypes;
