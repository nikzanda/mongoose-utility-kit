import { ensurePopulated, isPopulated } from 'mongoose-utility-kit';
import { Comment, User } from './models';

declare const commentId: string;

// #region is-populated
const comment = await Comment.findById(commentId).orFail();

if (isPopulated(comment.user)) {
  console.log(comment.user.name); // a UserDocument
}
else {
  console.log(comment.user?.toString()); // an ObjectId, or undefined if the field is not set
}
// #endregion is-populated

// #region is-populated-model
const leanComment = await Comment.findById(commentId).populate('user').lean().orFail();

isPopulated(leanComment.user); // true: an object with an _id
isPopulated(leanComment.user, User); // false: a plain object, not a User document
// #endregion is-populated-model

// #region ensure-populated
const populated = await Comment.findById(commentId).populate('user').orFail();

const author = ensurePopulated(populated.user); // UserDocument, or throws if not populated
const sameAuthor = ensurePopulated(populated.user, User); // throws unless a User document
// #endregion ensure-populated
