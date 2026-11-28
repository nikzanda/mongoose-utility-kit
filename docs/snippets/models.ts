/**
 * The models used by the examples of the documentation.
 */
import {
  HydratedDocument,
  Model,
  PopulatedDoc,
  Schema,
  Types,
  model,
} from 'mongoose';
import {
  toMap,
  ToMapQueryHelpers,
  toRecords,
  ToRecordsQueryHelpers,
} from 'mongoose-utility-kit';

// #region user
export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  manager?: PopulatedDoc<UserDocument>;
}

export type UserDocument = HydratedDocument<IUser>;

// The query helpers added by the plugins
type UserQueryHelpers = ToMapQueryHelpers<IUser, UserDocument>
  & ToRecordsQueryHelpers<IUser, UserDocument>;

export type UserModel = Model<IUser, UserQueryHelpers, {}, {}, UserDocument>;

const userSchema = new Schema<IUser, UserModel>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  manager: { type: Schema.Types.ObjectId, ref: 'User' },
});

userSchema.plugin(toMap);
userSchema.plugin(toRecords);

export const User = model<IUser, UserModel>('User', userSchema);
// #endregion user

// #region comment
export interface IComment {
  _id: Types.ObjectId;
  user: PopulatedDoc<UserDocument>;
  text: string;
}
// #endregion comment

export type CommentDocument = HydratedDocument<IComment>;

type CommentModel = Model<
  IComment,
  ToMapQueryHelpers<IComment, CommentDocument>,
  {},
  {},
  CommentDocument
>;

const commentSchema = new Schema<IComment, CommentModel>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true },
});

commentSchema.plugin(toMap);

export const Comment = model<IComment, CommentModel>('Comment', commentSchema);

export interface IProjectMember {
  user: PopulatedDoc<UserDocument>;
  role: 'owner' | 'editor';
}

export interface IProject {
  _id: Types.ObjectId;
  name: string;
  organizationId: string;
  members: IProjectMember[];
}

export type ProjectDocument = HydratedDocument<IProject>;

type ProjectModel = Model<
  IProject,
  ToMapQueryHelpers<IProject, ProjectDocument>,
  {},
  {},
  ProjectDocument
>;

const projectSchema = new Schema<IProject, ProjectModel>({
  name: { type: String, required: true },
  organizationId: { type: String, required: true },
  members: [{
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'editor'], required: true },
  }],
});

projectSchema.plugin(toMap);

export const Project = model<IProject, ProjectModel>('Project', projectSchema);

export interface ICustomer {
  _id: Types.ObjectId;
  name: string;
  projects: PopulatedDoc<ProjectDocument>[];
}

export type CustomerDocument = HydratedDocument<ICustomer>;

type CustomerModel = Model<
  ICustomer,
  ToMapQueryHelpers<ICustomer, CustomerDocument>,
  {},
  {},
  CustomerDocument
>;

const customerSchema = new Schema<ICustomer, CustomerModel>({
  name: { type: String, required: true },
  projects: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
});

customerSchema.plugin(toMap);

export const Customer = model<ICustomer, CustomerModel>('Customer', customerSchema);
