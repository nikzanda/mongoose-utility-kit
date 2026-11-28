import {
  areIdsEqual,
  findItemById,
  getPopulatedDocumentId,
  getPopulatedObjectId,
  includesId,
  parseObjectId,
  toIdSet,
  toObjectId,
  toObjectIds,
} from 'mongoose-utility-kit';
import {
  Comment,
  CommentDocument,
  CustomerDocument,
  ProjectDocument,
  UserDocument,
} from './models';

declare const comment: CommentDocument;
declare const comments: CommentDocument[];
declare const customer: CustomerDocument;
declare const project: ProjectDocument;
declare const user: UserDocument;
declare const users: UserDocument[];
declare const userIds: string[];
declare const input: string;

// #region get-id
getPopulatedDocumentId(comment.user); // '507f191e810c19729de860ea', populated or not

// An optional reference: undefined when it is not set, instead of an error
getPopulatedDocumentId(user.manager, { optional: true }); // string | undefined
// #endregion get-id

// #region get-object-id
const authorId = getPopulatedObjectId(comment.user); // Types.ObjectId
const commentsByAuthor = await Comment.find({ user: authorId });

getPopulatedObjectId(user.manager, { optional: true }); // Types.ObjectId | undefined
// #endregion get-object-id

// #region to-object-id
toObjectId('507f191e810c19729de860ea'); // Types.ObjectId
toObjectId(user); // the user's _id

// Aggregations do not cast strings to ObjectIds: convert them first
const userComments = await Comment.aggregate([
  { $match: { user: { $in: toObjectIds(userIds) } } },
]);
// #endregion to-object-id

// #region parse
const id = parseObjectId(input); // Types.ObjectId | undefined
if (id === undefined) {
  throw new Error('Invalid id');
}
// #endregion parse

// #region compare
areIdsEqual(comment.user, user); // true if the user wrote the comment, populated or not
areIdsEqual(user._id, user.id); // true: an ObjectId and its string
areIdsEqual(user, null); // false
// #endregion compare

// #region lists
// The users who wrote at least one comment: a Set<string> of ids, populated or not
const authorIds = toIdSet(comments.map((item) => item.user));
const silentUsers = users.filter((item) => !authorIds.has(item.id));

includesId(customer.projects, project); // true if the customer has the project

// With a function that reads the id of each item: the user's membership, or undefined
const membership = findItemById(project.members, user, (member) => member.user);
// #endregion lists
