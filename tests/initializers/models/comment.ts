import {
  Schema,
  Model,
  SchemaTypes,
  SchemaOptions,
  Types,
  HydratedDocument,
  PopulatedDoc,
  model,
} from 'mongoose';
import { toMap, ToMapQueryHelpers } from '../../../src';
import { UserHydratedDocument } from './user';

export interface IComment {
  _id: Types.ObjectId;
  user: PopulatedDoc<UserHydratedDocument>;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ICommentDocumentOverrides {}

interface ICommentVirtuals {
  id: string;
}

export type CommentHydratedDocument = HydratedDocument<
  IComment,
  ICommentDocumentOverrides & ICommentVirtuals
>;

export type CommentModelType = Model<
  IComment,
  ToMapQueryHelpers<IComment, CommentHydratedDocument>,
  ICommentDocumentOverrides,
  ICommentVirtuals,
  CommentHydratedDocument
>;

const options: SchemaOptions<IComment> = {
  timestamps: true,
  optimisticConcurrency: true,
};

const commentSchema = new Schema<IComment, CommentModelType>({
  user: {
    type: SchemaTypes.ObjectId,
    ref: 'User',
    required: true,
  },
  text: {
    type: SchemaTypes.String,
    trim: true,
  },
}, options);

commentSchema.index({ user: 1 });

commentSchema.plugin(toMap);

const Comment = model<IComment, CommentModelType>('Comment', commentSchema);

export default Comment;
