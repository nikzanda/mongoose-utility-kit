import {
  Document,
  HydratedDocument,
  PopulatedDoc,
  Types,
} from 'mongoose';
import {
  createByFieldLoader,
  createByIdLoader,
  createManyByFieldLoader,
  loadPopulated,
} from 'mongoose-utility-kit/dataloader';
import {
  CommentDocument,
  Customer,
  IProject,
  Project,
  ProjectDocument,
  User,
} from './models';

declare const currentOrganizationId: string;
declare const userId: string;

// #region create
// Create the loaders for each request: their cache must not be shared between users
export const createLoaders = (organizationId: string) => ({
  // By _id: null when not found, like findById()
  user: createByIdLoader(User),

  // By _id, only the projects of the organization, rejecting when not found
  project: createByIdLoader(Project, {
    filter: { organizationId },
    onMissing: (id) => new Error(`Project ${id} not found`),
  }),

  // By a unique field
  userByEmail: createByFieldLoader(User, 'email'),

  // One-to-many: the customers of each project, [] if none
  customersByProject: createManyByFieldLoader(Customer, 'projects'),
});
// #endregion create

const loaders = createLoaders(currentOrganizationId);

// #region load
// The loads of the same tick become one query; an ObjectId and its string share the cache
const [first, second] = await Promise.all([
  loaders.user.load(userId),
  loaders.user.load(new Types.ObjectId(userId)),
]);
// #endregion load

// #region load-populated
const resolvers = {
  Comment: {
    // comment.user itself if populated, otherwise loaded with the other users of the tick
    user: (comment: CommentDocument) => loadPopulated(comment.user, loaders.user),
  },
};
// #endregion load-populated

// #region load-populated-model
interface IActivity {
  _id: Types.ObjectId;
  // A reference typed with the raw fields: not the hydrated document of Project
  project: PopulatedDoc<Document<Types.ObjectId> & IProject>;
}

type ActivityDocument = HydratedDocument<IActivity>;

const activityResolvers = {
  Activity: {
    // ProjectDocument: activity.project if it is a Project document, otherwise loaded by id
    project: (activity: ActivityDocument): Promise<ProjectDocument> => (
      loadPopulated(activity.project, loaders.project, Project)
    ),
  },
};
// #endregion load-populated-model
