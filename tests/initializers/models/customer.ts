import {
  HydratedDocument,
  Model,
  PopulatedDoc,
  Schema,
  SchemaOptions,
  SchemaTypes,
  Types,
  model,
} from 'mongoose';
import mongooseLeanVirtuals from 'mongoose-lean-virtuals';
import {
  toMap,
  ToMapQueryHelpers,
  toRecords,
  ToRecordsQueryHelpers,
} from '../../../src';
import { TagHydratedDocument } from './tag';

// Same typing pattern as a real-world model: the query helpers are passed to Model, SchemaOptions
// and Schema, and the only virtual is the built-in `id`
export interface ICustomer {
  _id: Types.ObjectId;
  name: string;
  tags: PopulatedDoc<TagHydratedDocument>[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICustomerVirtuals {
  id: string;
}

export type CustomerInstance = HydratedDocument<ICustomer, ICustomerVirtuals>;

type CustomerQueryHelpers = ToMapQueryHelpers<ICustomer, CustomerInstance, ICustomerVirtuals> &
  ToRecordsQueryHelpers<ICustomer, CustomerInstance, ICustomerVirtuals>;

export type CustomerModelType = Model<
  ICustomer,
  CustomerQueryHelpers,
  {},
  ICustomerVirtuals,
  CustomerInstance
>;

type CustomerSchemaOptions = SchemaOptions<
  ICustomer,
  {},
  CustomerQueryHelpers,
  {},
  ICustomerVirtuals,
  CustomerInstance,
  CustomerModelType
>;

const options: CustomerSchemaOptions = {
  timestamps: true,
};

const customerSchema = new Schema<
  ICustomer,
  CustomerModelType,
  {},
  CustomerQueryHelpers,
  ICustomerVirtuals,
  {},
  CustomerSchemaOptions,
  ICustomer,
  CustomerInstance
>({
  name: {
    type: SchemaTypes.String,
    required: true,
    trim: true,
  },
  tags: {
    type: [SchemaTypes.String],
    ref: 'Tag',
    default: [],
  },
  isActive: {
    type: SchemaTypes.Boolean,
    default: true,
  },
}, options);

customerSchema.plugin(mongooseLeanVirtuals);
customerSchema.plugin(toMap);
customerSchema.plugin(toRecords);

const Customer = model<ICustomer, CustomerModelType>('Customer', customerSchema);

export default Customer;
