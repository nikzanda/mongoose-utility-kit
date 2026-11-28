/**
 * Type tests for the `toMap` and `toRecords` query helpers.
 *
 * Checked by `tsc --noEmit` (`yarn typecheck`), never executed: Jest only runs `*.test.ts` files.
 * The expected types of lean and projected queries are taken from the query itself, because they
 * differ between Mongoose 8 and 9.
 */
import { expectTypeOf } from 'expect-type';
import { HydratedDocument, Model } from 'mongoose';
import { ToMapQueryHelpers, ToRecordsQueryHelpers } from '../../src';
import Customer, {
  CustomerInstance,
  ICustomer,
  ICustomerVirtuals,
} from '../initializers/models/customer';
import Tag, { TagHydratedDocument } from '../initializers/models/tag';
import User, { IUser, IUserVirtuals, UserHydratedDocument } from '../initializers/models/user';

// The model of the README: a raw interface without `_id`
interface IMyModel {
  name: string;
  value: number;
}

interface IMyModelVirtuals {
  label: string;
}

type MyModelHydratedDocument = HydratedDocument<IMyModel, IMyModelVirtuals>;

declare const MyModel: Model<
  IMyModel,
  ToMapQueryHelpers<IMyModel, MyModelHydratedDocument, IMyModelVirtuals>
    & ToRecordsQueryHelpers<IMyModel, MyModelHydratedDocument, IMyModelVirtuals>,
  {},
  IMyModelVirtuals,
  MyModelHydratedDocument
>;

type ElementOf<T> = T extends readonly (infer E)[] ? E : never;

export const toMapTypes = async (ids: string[]) => {
  // Full documents, with and without virtuals
  expectTypeOf(await Customer.find({ _id: { $in: ids } }).toMap())
    .toEqualTypeOf<Map<string, CustomerInstance>>();
  expectTypeOf(await Tag.find().toMap()).toEqualTypeOf<Map<string, TagHydratedDocument>>();
  expectTypeOf(await User.find().toMap()).toEqualTypeOf<Map<string, UserHydratedDocument>>();
  expectTypeOf(await MyModel.find({}).toMap())
    .toEqualTypeOf<Map<string, MyModelHydratedDocument>>();
  expectTypeOf(await Customer.find().sort({ name: 1 }).limit(10).toMap())
    .toEqualTypeOf<Map<string, CustomerInstance>>();

  // Lean documents: the same element type as the lean query
  const leanCustomers = Customer.find().lean();
  expectTypeOf(await leanCustomers.toMap())
    .toEqualTypeOf<Map<string, ElementOf<Awaited<typeof leanCustomers>>>>();
  const leanTags = Tag.find().lean();
  expectTypeOf(await leanTags.toMap())
    .toEqualTypeOf<Map<string, ElementOf<Awaited<typeof leanTags>>>>();

  // Lean documents with virtuals (mongoose-lean-virtuals)
  expectTypeOf(
    await Customer.find().lean<(ICustomer & ICustomerVirtuals)[]>({ virtuals: true }).toMap(),
  ).toEqualTypeOf<Map<string, ICustomer & ICustomerVirtuals>>();
  expectTypeOf(await User.find().lean<(IUser & IUserVirtuals)[]>({ virtuals: true }).toMap())
    .toEqualTypeOf<Map<string, IUser & IUserVirtuals>>();
  expectTypeOf(
    await MyModel.find({}).lean<(IMyModel & IMyModelVirtuals)[]>({ virtuals: true }).toMap(),
  ).toEqualTypeOf<Map<string, IMyModel & IMyModelVirtuals>>();

  // Projections (typed by Mongoose 9)
  const projectedLean = Customer.find({ _id: { $in: ids } }, { _id: 1 }).lean();
  expectTypeOf(await projectedLean.toMap())
    .toEqualTypeOf<Map<string, ElementOf<Awaited<typeof projectedLean>>>>();
  const projected = Customer.find({}, { name: 1 });
  expectTypeOf(await projected.toMap())
    .toEqualTypeOf<Map<string, ElementOf<Awaited<typeof projected>>>>();

  // Single documents
  expectTypeOf(await Customer.findOne().toMap()).toEqualTypeOf<Map<string, CustomerInstance>>();
  expectTypeOf(await Customer.findById(ids[0]).orFail().toMap())
    .toEqualTypeOf<Map<string, CustomerInstance>>();
  const leanCustomer = Customer.findById(ids[0]).lean();
  expectTypeOf(await leanCustomer.toMap())
    .toEqualTypeOf<Map<string, NonNullable<Awaited<typeof leanCustomer>>>>();

  // Queries that do not return documents
  // @ts-expect-error distinct() returns values, not documents
  Customer.distinct('name').toMap();
  // @ts-expect-error updateMany() returns an update result
  Customer.updateMany({}, { isActive: false }).toMap();
  // @ts-expect-error countDocuments() returns a number
  Customer.countDocuments().toMap();
};

export const toRecordsTypes = async (ids: string[]) => {
  expectTypeOf(await Customer.find({ _id: { $in: ids } }).toRecords())
    .toEqualTypeOf<Record<string, CustomerInstance>>();
  expectTypeOf(await Tag.find().toRecords()).toEqualTypeOf<Record<string, TagHydratedDocument>>();
  expectTypeOf(await User.find().toRecords()).toEqualTypeOf<Record<string, UserHydratedDocument>>();

  const leanCustomers = Customer.find().lean();
  expectTypeOf(await leanCustomers.toRecords())
    .toEqualTypeOf<Record<string, ElementOf<Awaited<typeof leanCustomers>>>>();
  expectTypeOf(
    await Customer.find().lean<(ICustomer & ICustomerVirtuals)[]>({ virtuals: true }).toRecords(),
  ).toEqualTypeOf<Record<string, ICustomer & ICustomerVirtuals>>();

  const projectedLean = Customer.find({}, { _id: 1, name: 1 }).lean();
  expectTypeOf(await projectedLean.toRecords())
    .toEqualTypeOf<Record<string, ElementOf<Awaited<typeof projectedLean>>>>();

  expectTypeOf(await Customer.findOne().toRecords())
    .toEqualTypeOf<Record<string, CustomerInstance>>();

  // @ts-expect-error distinct() returns values, not documents
  Customer.distinct('name').toRecords();
  // @ts-expect-error deleteOne() returns a delete result
  Customer.deleteOne().toRecords();
};

export const keyTypes = async (ids: string[]) => {
  // toMap/toRecords with a key keep the document type
  expectTypeOf(await User.find().toMap('email')).toEqualTypeOf<Map<string, UserHydratedDocument>>();
  expectTypeOf(await User.find().toRecords('email'))
    .toEqualTypeOf<Record<string, UserHydratedDocument>>();
  const leanUsers = User.find().lean();
  expectTypeOf(await leanUsers.toMap((doc) => doc.email))
    .toEqualTypeOf<Map<string, ElementOf<Awaited<typeof leanUsers>>>>();
  expectTypeOf(await Customer.findById(ids[0]).toMap('name'))
    .toEqualTypeOf<Map<string, CustomerInstance>>();

  // The key function receives the document type
  User.find().toMap((doc) => {
    expectTypeOf(doc).toEqualTypeOf<UserHydratedDocument>();
    return doc._id;
  });

  // Grouping: a path whose value is an array of references
  expectTypeOf(await Customer.find().toGroupedMap('tags', { keys: ids }))
    .toEqualTypeOf<Map<string, CustomerInstance[]>>();
  const leanCustomers = Customer.find().lean();
  expectTypeOf(await leanCustomers.toGroupedMap((doc) => doc.tags))
    .toEqualTypeOf<Map<string, ElementOf<Awaited<typeof leanCustomers>>[]>>();

  // @ts-expect-error a Date is not a key
  User.find().toMap('createdAt');
  // @ts-expect-error a subdocument without _id is not a key (hydrated subdocuments always have _id
  // in Mongoose's types, even with `_id: false`: at runtime their documents are left out)
  User.find().lean().toMap('address');
  // @ts-expect-error an array is a key only for toGroupedMap()
  Customer.find().toMap('tags');
  // @ts-expect-error not a path of the documents
  User.find().toMap('nope');
  // @ts-expect-error toGroupedMap() needs a key
  Customer.find().toGroupedMap();
  // @ts-expect-error toGroupedMap() groups the results of find()
  Customer.findOne().toGroupedMap('tags');
};
