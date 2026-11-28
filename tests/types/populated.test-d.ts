/**
 * Type tests for the functions working with ids and populated documents.
 *
 * Checked by `tsc --noEmit` (`yarn typecheck`), never executed.
 */
import { expectTypeOf } from 'expect-type';
import { Types } from 'mongoose';
import {
  AnyModel,
  areIdsEqual,
  ensurePopulated,
  findByIds,
  findItemById,
  findOrReturnInstance,
  findOrReturnManyInstances,
  getPopulatedDocumentId,
  getPopulatedObjectId,
  HydratedDocOf,
  includesId,
  isPopulated,
  parseObjectId,
  RawDocOf,
  toIdSet,
  toObjectId,
  toObjectIds,
} from '../../src';
import Comment from '../initializers/models/comment';
import Customer from '../initializers/models/customer';
import Tag, { ITag, TagHydratedDocument } from '../initializers/models/tag';
import User, { IUser, UserHydratedDocument } from '../initializers/models/user';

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

  // isPopulated() and ensurePopulated() with a model narrow to its hydrated document
  const leanComment = await Comment.findOne().populate('user').lean().orFail();
  if (isPopulated(leanComment.user, User)) {
    expectTypeOf(leanComment.user).toEqualTypeOf<UserHydratedDocument>();
  }
  expectTypeOf(ensurePopulated(leanComment.user, User)).toEqualTypeOf<UserHydratedDocument>();

  // findByIds(): hydrated documents with a model, the query's documents with a query
  expectTypeOf(await findByIds(User, [comment.user, user._id, 'x', null]))
    .toEqualTypeOf<UserHydratedDocument[]>();
  const leanUsers = User.find({ name: 'x' }).lean();
  expectTypeOf(await findByIds(leanUsers, new Set(['x'])))
    .toEqualTypeOf<Awaited<typeof leanUsers>>();
  expectTypeOf(await findByIds(Tag, ['tag-a'], { onMissing: 'ignore' }))
    .toEqualTypeOf<TagHydratedDocument[]>();
  // @ts-expect-error a query is not an id
  findByIds(User, [User.findOne()]);

  // Model helper types
  expectTypeOf<HydratedDocOf<typeof User>>().toEqualTypeOf<UserHydratedDocument>();
  expectTypeOf<RawDocOf<typeof User>>().toEqualTypeOf<IUser>();
  expectTypeOf<RawDocOf<typeof Tag>>().toEqualTypeOf<ITag>();
  expectTypeOf(User).toExtend<AnyModel>();
  expectTypeOf(Customer).toExtend<AnyModel>();

  // Id helpers
  expectTypeOf(getPopulatedDocumentId(comment.user, { optional: true }))
    .toEqualTypeOf<string | undefined>();
  expectTypeOf(getPopulatedObjectId(comment.user)).toEqualTypeOf<Types.ObjectId>();
  expectTypeOf(getPopulatedObjectId(leanComment.user)).toEqualTypeOf<Types.ObjectId>();
  expectTypeOf(getPopulatedObjectId(comment.user, { optional: true }))
    .toEqualTypeOf<Types.ObjectId | undefined>();
  expectTypeOf(toObjectIds(['x', user._id, user])).toEqualTypeOf<Types.ObjectId[]>();
  expectTypeOf(parseObjectId('x' as unknown)).toEqualTypeOf<Types.ObjectId | undefined>();
  expectTypeOf(toIdSet([comment.user, user, null])).toEqualTypeOf<Set<string>>();
  expectTypeOf(includesId([user, user._id], comment.user)).toEqualTypeOf<boolean>();
  expectTypeOf(findItemById([user], comment.user))
    .toEqualTypeOf<UserHydratedDocument | undefined>();
  const participants = [{ member: comment.user, role: 'teacher' }];
  expectTypeOf(findItemById(participants, user, (participant) => participant.member))
    .toEqualTypeOf<{ member: typeof comment.user; role: string } | undefined>();
  // @ts-expect-error a number is not convertible to an ObjectId
  getPopulatedObjectId(12);
  // @ts-expect-error without getId, the items must be ids or documents
  includesId([{ member: user._id }], user);
};

export default populatedTypes;
