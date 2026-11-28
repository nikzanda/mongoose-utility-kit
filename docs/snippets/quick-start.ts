import {
  areIdsEqual,
  findByIds,
  getPopulatedDocumentId,
  isPopulated,
} from 'mongoose-utility-kit';
import { createByIdLoader, loadPopulated } from 'mongoose-utility-kit/dataloader';
import { Comment, Customer, User } from './models';

declare const commentId: string;
declare const userIds: string[];
declare const projectIds: string[];

// #region ids
const comment = await Comment.findById(commentId).orFail();

getPopulatedDocumentId(comment.user); // the user's id as a string, populated or not
areIdsEqual(comment.user, userIds[0]); // compares ids, documents and references

if (isPopulated(comment.user, User)) {
  console.log(comment.user.name); // here comment.user is a UserDocument
}
// #endregion ids

// #region find
// The users in the order of userIds: throws if one of them does not exist
const users = await findByIds(User, userIds);
// #endregion find

// #region plugins
const usersByEmail = await User.find().toMap('email'); // Map<string, UserDocument>

const customersByProject = await Customer.find({ projects: { $in: projectIds } })
  .toGroupedMap('projects', { keys: projectIds }); // Map<string, CustomerDocument[]>
// #endregion plugins

// #region dataloader
const userLoader = createByIdLoader(User);

// The populated user, or one query for all the users loaded in the same tick
const author = await loadPopulated(comment.user, userLoader);
// #endregion dataloader
