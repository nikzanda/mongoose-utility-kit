import {
  DocumentsNotFoundError,
  findByIds,
  findOrReturnInstance,
  findOrReturnManyInstances,
} from 'mongoose-utility-kit';
import {
  Comment,
  CustomerDocument,
  Project,
  User,
} from './models';

declare const userIds: string[];
declare const projectIds: string[];
declare const organizationId: string;
declare const commentId: string;
declare const customer: CustomerDocument;

// #region find-by-ids
const users = await findByIds(User, userIds); // UserDocument[], in the order of userIds
// #endregion find-by-ids

// #region missing
try {
  await findByIds(User, userIds);
}
catch (error) {
  if (error instanceof DocumentsNotFoundError) {
    console.log(error.modelName, error.missingIds); // 'User', ['507f191e810c19729de860ea']
  }
}

// Throw your own error
await findByIds(User, userIds, {
  onMissing: (missingIds) => new Error(`Unknown users: ${missingIds.join(', ')}`),
});

// Return only the documents that exist
await findByIds(User, userIds, { onMissing: 'ignore' });
// #endregion missing

// #region query
// Only the projects of the organization, as lean documents
const projects = await findByIds(Project.find({ organizationId }).lean(), projectIds);
// #endregion query

// #region find-or-return
const comment = await Comment.findById(commentId).orFail();

// comment.user itself if populated, otherwise User.findById(comment.user)
const author = await findOrReturnInstance(comment.user, User);

// With your own error when the user does not exist
await findOrReturnInstance(comment.user, User, () => new Error('User not found'));
// #endregion find-or-return

// #region find-or-return-many
// The populated projects as they are, plus one query for the others
const customerProjects = await findOrReturnManyInstances(customer.projects, Project);
// #endregion find-or-return-many
