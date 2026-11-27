import {
  HydratedDocument,
  Model,
  Schema,
  SchemaTypes,
  model,
} from 'mongoose';
import {
  toMap,
  ToMapQueryHelpers,
  toRecords,
  ToRecordsQueryHelpers,
} from '../../../src';

// A model without virtuals (TVirtuals omitted) and with custom string ids
export interface ITag {
  _id: string;
  name: string;
}

export type TagHydratedDocument = HydratedDocument<ITag>;

export type TagModelType = Model<
  ITag,
  ToMapQueryHelpers<ITag, TagHydratedDocument> & ToRecordsQueryHelpers<ITag, TagHydratedDocument>,
  {},
  {},
  TagHydratedDocument
>;

const tagSchema = new Schema<ITag, TagModelType>({
  _id: {
    type: SchemaTypes.String,
    required: true,
  },
  name: {
    type: SchemaTypes.String,
    required: true,
    trim: true,
  },
});

tagSchema.plugin(toMap);
tagSchema.plugin(toRecords);

const Tag = model<ITag, TagModelType>('Tag', tagSchema);

export default Tag;
