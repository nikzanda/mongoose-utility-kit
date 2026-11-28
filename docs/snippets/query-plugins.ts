import { Customer, Project, User } from './models';

declare const userIds: string[];
declare const userId: string;
declare const projectIds: string[];

// #region to-map
const users = await User.find({ _id: { $in: userIds } }).toMap(); // Map<string, UserDocument>
const user = users.get(userIds[0]); // UserDocument | undefined

const records = await User.find().toRecords(); // Record<string, UserDocument>
// #endregion to-map

// #region query-types
const leanUsers = await User.find().lean().toMap(); // the values are lean users
const names = await User.find({}, { name: 1 }).lean().toMap(); // Mongoose 9: only _id and name
const one = await User.findById(userId).toMap(); // one entry, or none
// #endregion query-types

// #region keys
// By a top-level field
const usersByEmail = await User.find().toMap('email'); // Map<string, UserDocument>

// By a function, e.g. a composite key
const projectsByName = await Project.find().lean()
  .toMap((project) => `${project.organizationId}/${project.name}`);
// #endregion keys

// #region groups
// The customers of each project: a customer with two projects is in both groups
const customersByProject = await Customer.find({ projects: { $in: projectIds } })
  .toGroupedMap('projects', { keys: projectIds }); // [] for the projects without customers

// The users of each manager, populated or not
const teams = await User.find({ manager: { $exists: true } }).toGroupedMap('manager');
// #endregion groups
