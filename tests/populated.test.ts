import { Error as MongooseError, Types } from 'mongoose';
import {
  areIdsEqual,
  DocumentsNotFoundError,
  ensurePopulated,
  findByIds,
  findItemById,
  findOrReturnInstance,
  findOrReturnManyInstances,
  getPopulatedDocumentId,
  getPopulatedObjectId,
  includesId,
  isPopulated,
  parseObjectId,
  toIdSet,
  toObjectId,
  toObjectIds,
} from '../src';
import User, { UserHydratedDocument } from './initializers/models/user';
import Comment, { IComment } from './initializers/models/comment';
import Customer, { CustomerInstance } from './initializers/models/customer';
import Tag from './initializers/models/tag';

/**
 * An ObjectId created by another copy of `bson` (e.g. a different version nested in node_modules):
 * same shape and `_bsontype`, but `instanceof Types.ObjectId` is false.
 */
class ForeignObjectId {
  readonly #hex: string;

  constructor(hex: string) {
    this.#hex = hex;
  }

  // eslint-disable-next-line class-methods-use-this
  get _bsontype() {
    return 'ObjectId' as const;
  }

  get id() {
    return Buffer.from(this.#hex, 'hex');
  }

  toHexString() {
    return this.#hex;
  }

  toString() {
    return this.#hex;
  }
}

let user: UserHydratedDocument;
let user2: UserHydratedDocument;
let customer: CustomerInstance;

beforeAll(async () => {
  user = await User.create({
    name: 'Nicolò',
    surname: 'Zandarin',
    email: 'nicolo.zandarin@email.com',
    password: 'password',
    address: {
      streetAddress: '',
      postalCode: '',
      city: '',
      province: '',
      country: 'Italy',
    },
  });

  user2 = await User.create({
    name: 'Mario',
    surname: 'Rossi',
    email: 'mario.rossi@email.com',
    password: 'password2',
    address: {
      streetAddress: '',
      postalCode: '',
      city: '',
      province: '',
      country: 'Italy',
    },
  });

  await Comment.create({
    user,
    text: 'post comment',
  });

  await Tag.create([
    { _id: 'tag-a', name: 'A' },
    { _id: 'tag-b', name: 'B' },
  ]);

  customer = await Customer.create({
    name: 'ACME',
    tags: ['tag-a'],
  });
});

const checkType = (u: any): u is UserHydratedDocument => u instanceof User;

describe('getPopulatedDocumentId', () => {
  it('should return the string representation of a Types.ObjectId', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    const result = getPopulatedDocumentId(comment.user);
    expect(result).toBe(user.id);
  });

  it('should return the id property if it exists', async () => {
    const comment = await Comment
      .findOne()
      .populate<{ user: UserHydratedDocument }>('user')
      .orFail();
    const result = getPopulatedDocumentId(comment.user);
    expect(result).toBe(user.id);
  });

  it('should return the _id property if id does not exist', async () => {
    const comment = await Comment
      .findOne()
      .lean()
      .populate<{ user: IComment['user'] }>('user')
      .orFail();
    const result = getPopulatedDocumentId(comment.user);
    expect(result).toBe(user.id);
  });

  it('should handle null or undefined input gracefully', () => {
    expect(() => getPopulatedDocumentId(null as any)).toThrow('Expected a populated document or ObjectId, got: object');
    expect(() => getPopulatedDocumentId(undefined as any)).toThrow('Expected a populated document or ObjectId, got: undefined');
  });

  it('should return a raw string id of a reference that is not populated', () => {
    expect(getPopulatedDocumentId(customer.tags[0])).toBe('tag-a');
  });

  it('should return the string id of a populated document with a string _id', async () => {
    const populated = await Customer
      .findById(customer._id)
      .populate('tags')
      .orFail();
    expect(getPopulatedDocumentId(populated.tags[0])).toBe('tag-a');
  });

  it('should accept falsy ids that are not null or undefined', () => {
    expect(getPopulatedDocumentId({ _id: 0 } as any)).toBe('0');
    expect(getPopulatedDocumentId(0 as any)).toBe('0');
  });

  it('should return the hex string of an ObjectId created by another copy of bson', () => {
    const hex = new Types.ObjectId().toHexString();
    expect(getPopulatedDocumentId(new ForeignObjectId(hex) as any)).toBe(hex);
  });

  it('should throw for a document without _id', () => {
    expect(() => getPopulatedDocumentId({ _id: undefined } as any)).toThrow('Expected a populated document or ObjectId, got: object');
  });
});

describe('findOrReturnInstance', () => {
  it('should find a document by ID', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    const result = await findOrReturnInstance(comment.user!, User);
    expect(result.id).toBe(user.id);
    expect(result.name).toBe(user.name);
    expect(result.fullName).toBe(user.fullName);
    expect(result.address.country).toBe(user.address.country);
    expect(checkType(result)).toBe(true);
  });

  it('return the extracted user instance', async () => {
    const comment = await Comment
      .findOne()
      .populate<{ user: UserHydratedDocument }>('user')
      .orFail();
    const result = await findOrReturnInstance(comment.user, User);
    expect(result.id).toBe(user.id);
    expect(result.name).toBe(user.name);
    expect(result.fullName).toBe(user.fullName);
    expect(result.address.country).toBe(user.address.country);
    expect(checkType(result)).toBe(true);
  });

  it('should throw an error if the document is not found', async () => {
    const invalidId = new Types.ObjectId();
    await expect(findOrReturnInstance(invalidId, Comment)).rejects.toThrow();
  });

  it('should throw a custom Error instance when document is not found', async () => {
    const invalidId = new Types.ObjectId();
    const customError = new Error('Custom not found error');
    await expect(
      findOrReturnInstance(invalidId, Comment, customError),
    ).rejects.toThrow('Custom not found error');
  });

  it('should throw an error from factory function when document is not found', async () => {
    const invalidId = new Types.ObjectId();
    const errorFactory = () => new Error('Factory error message');
    await expect(
      findOrReturnInstance(invalidId, Comment, errorFactory),
    ).rejects.toThrow('Factory error message');
  });

  it('should find a document by string ID', async () => {
    const result = await findOrReturnInstance(user._id.toString(), User);
    expect(result.id).toBe(user.id);
    expect(result.name).toBe(user.name);
    expect(checkType(result)).toBe(true);
  });

  it('should find a document of a model with string ids', async () => {
    const result = await findOrReturnInstance(customer.tags[0], Tag);
    expect(result._id).toBe('tag-a');
  });

  it('should reject as not found when the id is null or undefined', async () => {
    await expect(findOrReturnInstance(undefined, User))
      .rejects.toThrow(MongooseError.DocumentNotFoundError);
    await expect(findOrReturnInstance(null, User, new Error('Missing user')))
      .rejects.toThrow('Missing user');
  });

  it('should reject with a CastError for an invalid string ID', async () => {
    await expect(findOrReturnInstance('not-a-valid-objectid', User))
      .rejects.toThrow(MongooseError.CastError);
  });
});

describe('findOrReturnManyInstances', () => {
  it('should return documents from mixed instances and ObjectIds', async () => {
    const result = await findOrReturnManyInstances(
      [user, user2._id],
      User,
    );
    expect(result).toHaveLength(2);
    const ids = result.map((u) => u.id);
    expect(ids).toContain(user.id);
    expect(ids).toContain(user2.id);
    result.forEach((u) => {
      expect(checkType(u)).toBe(true);
    });
  });

  it('should return instances directly when all are already documents', async () => {
    const result = await findOrReturnManyInstances([user, user2], User);
    expect(result).toHaveLength(2);
    const ids = result.map((u) => u.id);
    expect(ids).toContain(user.id);
    expect(ids).toContain(user2.id);
  });

  it('should find documents when all are ObjectIds', async () => {
    const result = await findOrReturnManyInstances(
      [user._id, user2._id],
      User,
    );
    expect(result).toHaveLength(2);
    const ids = result.map((u) => u.id);
    expect(ids).toContain(user.id);
    expect(ids).toContain(user2.id);
  });

  it('should return an empty array for empty input', async () => {
    const result = await findOrReturnManyInstances([], User);
    expect(result).toHaveLength(0);
  });

  it('should silently ignore non-existent ObjectIds', async () => {
    const nonExistentId = new Types.ObjectId();
    const result = await findOrReturnManyInstances(
      [user, nonExistentId],
      User,
    );
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(user.id);
  });

  it('should handle string IDs in the input array', async () => {
    const result = await findOrReturnManyInstances(
      [user, user2._id.toString()],
      User,
    );
    expect(result).toHaveLength(2);
    const ids = result.map((u) => u.id);
    expect(ids).toContain(user.id);
    expect(ids).toContain(user2.id);
  });

  it('should find documents when all are string IDs', async () => {
    const result = await findOrReturnManyInstances(
      [user._id.toString(), user2._id.toString()],
      User,
    );
    expect(result).toHaveLength(2);
    const ids = result.map((u) => u.id);
    expect(ids).toContain(user.id);
    expect(ids).toContain(user2.id);
  });

  it('should skip null and undefined values', async () => {
    const result = await findOrReturnManyInstances(
      [user, null, undefined, user2._id.toString()],
      User,
    );
    expect(result).toHaveLength(2);
    const ids = result.map((u) => u.id);
    expect(ids).toContain(user.id);
    expect(ids).toContain(user2.id);
  });

  it('should find documents of a model with string ids', async () => {
    const result = await findOrReturnManyInstances(['tag-a', 'tag-b'], Tag);
    expect(result.map((tag) => tag._id).sort()).toEqual(['tag-a', 'tag-b']);
  });

  it('should accept an array of references that are not populated', async () => {
    const result = await findOrReturnManyInstances(customer.tags, Tag);
    expect(result.map((tag) => tag._id)).toEqual(['tag-a']);
  });

  it('should find documents by ObjectIds created by another copy of bson', async () => {
    const result = await findOrReturnManyInstances(
      [new ForeignObjectId(user._id.toHexString()) as unknown as Types.ObjectId],
      User,
    );
    expect(result.map((u) => u.id)).toEqual([user.id]);
  });

  it('should reject with a CastError for an invalid string ID', async () => {
    await expect(findOrReturnManyInstances(['not-a-valid-objectid'], User))
      .rejects.toThrow(MongooseError.CastError);
  });
});

describe('isPopulated', () => {
  it('should return false for an ObjectId', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    expect(isPopulated(comment.user)).toBe(false);
  });

  it('should return true for a populated document', async () => {
    const comment = await Comment
      .findOne()
      .populate<{ user: UserHydratedDocument }>('user')
      .orFail();
    expect(isPopulated(comment.user)).toBe(true);
  });

  it('should return false for null', () => {
    expect(isPopulated(null as any)).toBe(false);
  });

  it('should return false for undefined', () => {
    expect(isPopulated(undefined as any)).toBe(false);
  });

  it('should return true for a plain object with _id', () => {
    const plainObj = { _id: new Types.ObjectId(), name: 'test' };
    expect(isPopulated(plainObj as any)).toBe(true);
  });

  it('should return false for an ObjectId created by another copy of bson', () => {
    const foreign = new ForeignObjectId(new Types.ObjectId().toHexString());
    expect(isPopulated(foreign as any)).toBe(false);
  });

  it('should return false for a raw string id', () => {
    expect(isPopulated(customer.tags[0])).toBe(false);
  });
});

describe('toObjectId', () => {
  it('should return the same ObjectId when given an ObjectId', () => {
    const objectId = new Types.ObjectId();
    const result = toObjectId(objectId);
    expect(result).toBe(objectId);
  });

  it('should create an ObjectId from a valid hex string', () => {
    const hex = new Types.ObjectId().toString();
    const result = toObjectId(hex);
    expect(result).toBeInstanceOf(Types.ObjectId);
    expect(result.toString()).toBe(hex);
  });

  it('should return _id from a Document', () => {
    const result = toObjectId(user);
    expect(result).toBeInstanceOf(Types.ObjectId);
    expect(result.toString()).toBe(user._id.toString());
  });

  it('should throw for an invalid hex string', () => {
    expect(() => toObjectId('not-a-valid-objectid')).toThrow();
  });

  it('should throw instead of generating a new ObjectId for null, undefined and numbers', () => {
    expect(() => toObjectId(null as any)).toThrow('Cannot convert null to an ObjectId');
    expect(() => toObjectId(undefined as any)).toThrow('Cannot convert undefined to an ObjectId');
    expect(() => toObjectId(12 as any)).toThrow('Cannot convert number to an ObjectId');
  });

  it('should throw for a document without _id', () => {
    expect(() => toObjectId({ _id: undefined } as any)).toThrow('Cannot convert undefined to an ObjectId');
  });

  it('should convert the hex string _id of a document', () => {
    const hex = new Types.ObjectId().toHexString();
    const result = toObjectId({ _id: hex } as any);
    expect(result).toBeInstanceOf(Types.ObjectId);
    expect(result.toHexString()).toBe(hex);
  });

  it('should convert an ObjectId created by another copy of bson', () => {
    const hex = new Types.ObjectId().toHexString();
    const result = toObjectId(new ForeignObjectId(hex) as any);
    expect(result).toBeInstanceOf(Types.ObjectId);
    expect(result.toHexString()).toBe(hex);
  });
});

describe('areIdsEqual', () => {
  it('should return true for the same ObjectId', () => {
    expect(areIdsEqual(user._id, user._id)).toBe(true);
  });

  it('should return true for an ObjectId and its string representation', () => {
    expect(areIdsEqual(user._id, user._id.toString())).toBe(true);
  });

  it('should return true for a Document and its ObjectId', () => {
    expect(areIdsEqual(user, user._id)).toBe(true);
  });

  it('should return true for two Documents with the same _id', () => {
    expect(areIdsEqual(user, user)).toBe(true);
  });

  it('should return false for different IDs', () => {
    expect(areIdsEqual(user._id, user2._id)).toBe(false);
  });

  it('should return false when first argument is null', () => {
    expect(areIdsEqual(null, user._id)).toBe(false);
  });

  it('should return false when second argument is null', () => {
    expect(areIdsEqual(user._id, null)).toBe(false);
  });

  it('should return false when first argument is undefined', () => {
    expect(areIdsEqual(undefined, user._id)).toBe(false);
  });

  it('should return false when both arguments are null', () => {
    expect(areIdsEqual(null, null)).toBe(false);
  });

  it('should return true for a populated document and an ObjectId', async () => {
    const comment = await Comment
      .findOne()
      .populate<{ user: UserHydratedDocument }>('user')
      .orFail();
    expect(areIdsEqual(comment.user, user._id)).toBe(true);
  });

  it('should return false instead of throwing for a document without _id', () => {
    expect(areIdsEqual({ _id: undefined }, user._id)).toBe(false);
    expect(areIdsEqual(user._id, { _id: null })).toBe(false);
  });

  it('should compare string ids', async () => {
    const tag = await Tag.findById('tag-a').orFail();
    expect(areIdsEqual(customer.tags[0], tag)).toBe(true);
    expect(areIdsEqual(customer.tags[0], 'tag-b')).toBe(false);
  });

  it('should compare ObjectIds created by another copy of bson', () => {
    expect(areIdsEqual(new ForeignObjectId(user._id.toHexString()) as any, user)).toBe(true);
  });
});

describe('ensurePopulated', () => {
  it('should return the populated document', async () => {
    const comment = await Comment
      .findOne()
      .populate<{ user: UserHydratedDocument }>('user')
      .orFail();
    const result = ensurePopulated(comment.user);
    expect(result.name).toBe(user.name);
    expect(checkType(result)).toBe(true);
  });

  it('should throw when given an ObjectId', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    expect(() => ensurePopulated(comment.user)).toThrow('Expected a populated document, got: object');
  });

  it('should throw when given null', () => {
    expect(() => ensurePopulated(null as any)).toThrow('Expected a populated document, got: object');
  });

  it('should throw when given undefined', () => {
    expect(() => ensurePopulated(undefined as any)).toThrow('Expected a populated document, got: undefined');
  });

  it('should throw when given an ObjectId created by another copy of bson', () => {
    const foreign = new ForeignObjectId(new Types.ObjectId().toHexString());
    expect(() => ensurePopulated(foreign as any)).toThrow('Expected a populated document, got: object');
  });
});

describe('isPopulated with a model', () => {
  it('should return true for a populated hydrated document of the model', async () => {
    const comment = await Comment
      .findOne()
      .populate('user')
      .orFail();
    expect(isPopulated(comment.user, User)).toBe(true);
  });

  it('should return false for a lean populated document, unlike without the model', async () => {
    const comment = await Comment
      .findOne()
      .populate('user')
      .lean()
      .orFail();
    expect(isPopulated(comment.user)).toBe(true);
    expect(isPopulated(comment.user, User)).toBe(false);
  });

  it('should return false for an ObjectId, null, undefined and documents of other models', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    expect(isPopulated(comment.user, User)).toBe(false);
    expect(isPopulated(null, User)).toBe(false);
    expect(isPopulated(undefined, User)).toBe(false);
    expect(isPopulated(customer, User)).toBe(false);
  });
});

describe('ensurePopulated with a model', () => {
  it('should return the populated document of the model', async () => {
    const comment = await Comment
      .findOne()
      .populate('user')
      .orFail();
    expect(ensurePopulated(comment.user, User).name).toBe(user.name);
  });

  it('should throw with the model name for a lean document', async () => {
    const comment = await Comment
      .findOne()
      .populate('user')
      .lean()
      .orFail();
    expect(() => ensurePopulated(comment.user, User)).toThrow('Expected a User document, got: object');
  });
});

describe('findByIds', () => {
  it('should return the documents in the order of the ids, without duplicates', async () => {
    const result = await findByIds(User, [user2.id, user._id, user2._id]);
    expect(result.map((u) => u.id)).toEqual([user2.id, user.id]);
    expect(result[0]).toBeInstanceOf(User);
  });

  it('should skip null and undefined and not query without ids', async () => {
    const find = jest.spyOn(User, 'find');
    try {
      await expect(findByIds(User, [])).resolves.toEqual([]);
      await expect(findByIds(User, [null, undefined])).resolves.toEqual([]);
      expect(find).not.toHaveBeenCalled();
    }
    finally {
      find.mockRestore();
    }
  });

  it('should accept references and documents', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    const result = await findByIds(User, new Set([comment.user, user2]));
    expect(result.map((u) => u.id)).toEqual([user.id, user2.id]);
  });

  it('should reject with DocumentsNotFoundError when some documents are missing', async () => {
    const missingId = new Types.ObjectId().toHexString();
    const error = await findByIds(User, [user.id, missingId]).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DocumentsNotFoundError);
    expect(error).toBeInstanceOf(MongooseError.DocumentNotFoundError);
    expect(error).toMatchObject({
      name: 'DocumentNotFoundError',
      modelName: 'User',
      missingIds: [missingId],
    });
  });

  it('should reject with the error of onMissing', async () => {
    const missingId = new Types.ObjectId().toHexString();
    await expect(findByIds(User, [missingId], {
      onMissing: (ids) => new Error(`Missing users: ${ids.join(', ')}`),
    })).rejects.toThrow(`Missing users: ${missingId}`);
  });

  it('should ignore missing documents with onMissing: ignore', async () => {
    const result = await findByIds(User, [new Types.ObjectId(), user.id], { onMissing: 'ignore' });
    expect(result.map((u) => u.id)).toEqual([user.id]);
  });

  it('should run a given find() query, whose filter makes documents missing', async () => {
    const query = User.find({ email: user.email }, { name: 1 }).lean();
    const result = await findByIds(query, [user2.id, user.id], { onMissing: 'ignore' });
    expect(result).toHaveLength(1);
    expect(result[0]).not.toBeInstanceOf(User);
    expect(result[0]).toEqual({ _id: user._id, name: user.name });

    await expect(findByIds(User.find({ email: user.email }), [user2.id]))
      .rejects.toThrow(DocumentsNotFoundError);
  });

  it('should match uppercase hex ids', async () => {
    const result = await findByIds(User, [user.id.toUpperCase()]);
    expect(result.map((u) => u.id)).toEqual([user.id]);
  });

  it('should find documents with string ids', async () => {
    const result = await findByIds(Tag, ['tag-b', 'tag-a']);
    expect(result.map((tag) => tag._id)).toEqual(['tag-b', 'tag-a']);
  });

  it('should reject with a CastError for an invalid id', async () => {
    await expect(findByIds(User, ['not-a-valid-objectid'])).rejects.toThrow(MongooseError.CastError);
  });

  it('should reject on queries other than find()', async () => {
    await expect(findByIds(User.findOne() as any, [user.id]))
      .rejects.toThrow('findByIds() needs a find() query, got findOne()');
  });
});

describe('getPopulatedDocumentId with { optional: true }', () => {
  it('should return undefined for null and undefined', () => {
    expect(getPopulatedDocumentId(undefined, { optional: true })).toBeUndefined();
    expect(getPopulatedDocumentId(null, { optional: true })).toBeUndefined();
  });

  it('should return the id of a reference that is set', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    expect(getPopulatedDocumentId(comment.user, { optional: true })).toBe(user.id);
  });

  it('should still throw for a value that is not an id', () => {
    expect(() => getPopulatedDocumentId({} as any, { optional: true }))
      .toThrow('Expected a populated document or ObjectId, got: object');
  });
});

describe('getPopulatedObjectId', () => {
  it('should return the ObjectId of a reference that is not populated', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    const result = getPopulatedObjectId(comment.user);
    expect(result).toBeInstanceOf(Types.ObjectId);
    expect(result.equals(user._id)).toBe(true);
  });

  it('should return the _id of a populated document, hydrated or lean', async () => {
    const comment = await Comment
      .findOne()
      .populate('user')
      .orFail();
    expect(getPopulatedObjectId(comment.user).equals(user._id)).toBe(true);
    const leanComment = await Comment
      .findOne()
      .populate('user')
      .lean()
      .orFail();
    expect(getPopulatedObjectId(leanComment.user).equals(user._id)).toBe(true);
  });

  it('should convert hex strings and ObjectIds created by another copy of bson', () => {
    const hex = new Types.ObjectId().toHexString();
    expect(getPopulatedObjectId(hex).toHexString()).toBe(hex);
    const foreign = getPopulatedObjectId(new ForeignObjectId(hex) as any);
    expect(foreign).toBeInstanceOf(Types.ObjectId);
    expect(foreign.toHexString()).toBe(hex);
  });

  it('should throw for null and undefined, unless optional', () => {
    expect(() => getPopulatedObjectId(undefined)).toThrow('Expected a populated document or ObjectId, got: undefined');
    expect(() => getPopulatedObjectId(null)).toThrow('Expected a populated document or ObjectId, got: null');
    expect(getPopulatedObjectId(undefined, { optional: true })).toBeUndefined();
    expect(getPopulatedObjectId(null, { optional: true })).toBeUndefined();
  });

  it('should throw for a document whose _id is not an ObjectId', async () => {
    const tag = await Tag.findById('tag-a').orFail();
    expect(() => getPopulatedObjectId(tag)).toThrow();
  });
});

describe('toObjectIds', () => {
  it('should convert hex strings, ObjectIds and documents, in order', () => {
    const hex = new Types.ObjectId().toHexString();
    const result = toObjectIds([hex, user2._id, user]);
    expect(result.every((id) => id instanceof Types.ObjectId)).toBe(true);
    expect(result.map((id) => id.toHexString())).toEqual([hex, user2.id, user.id]);
    expect(toObjectIds([])).toEqual([]);
  });

  it('should name the index of a value that cannot be converted', () => {
    expect(() => toObjectIds([user._id, 'not-a-valid-objectid']))
      .toThrow('Cannot convert the value at index 1 to an ObjectId');
    expect(() => toObjectIds([null as any])).toThrow('Cannot convert the value at index 0 to an ObjectId: Cannot convert null to an ObjectId');
  });
});

describe('parseObjectId', () => {
  it('should parse 24-character hex strings in any case and ObjectIds', () => {
    const hex = new Types.ObjectId().toHexString();
    expect(parseObjectId(hex)?.toHexString()).toBe(hex);
    expect(parseObjectId(hex.toUpperCase())?.toHexString()).toBe(hex);
    expect(parseObjectId(user._id)).toBe(user._id);
    expect(parseObjectId(new ForeignObjectId(hex))).toBeInstanceOf(Types.ObjectId);
  });

  it('should return undefined for anything else, including 12-character strings', () => {
    expect(parseObjectId('aaaaaaaaaaaa')).toBeUndefined();
    expect(parseObjectId('not-a-valid-objectid')).toBeUndefined();
    expect(parseObjectId(null)).toBeUndefined();
    expect(parseObjectId(undefined)).toBeUndefined();
    expect(parseObjectId(12)).toBeUndefined();
    expect(parseObjectId(user)).toBeUndefined();
  });
});

describe('toIdSet', () => {
  it('should collect the distinct ids of ids, documents and references', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    const result = toIdSet([user._id, user.id, user2, null, undefined, comment.user]);
    expect([...result]).toEqual([user.id, user2.id]);
  });

  it('should throw for a value that is not an id', () => {
    expect(() => toIdSet([user._id, {} as any])).toThrow(TypeError);
  });
});

describe('includesId', () => {
  it('should find an id among ids and documents', () => {
    expect(includesId([user2._id, user], user.id)).toBe(true);
    expect(includesId([user2._id], user)).toBe(false);
    expect(includesId([user._id], null)).toBe(false);
    expect(includesId(new Set([customer.tags[0]]), 'tag-a')).toBe(true);
  });

  it('should read the id of each item with getId', () => {
    const participants = [{ member: user2._id }, { member: user }, { member: undefined }];
    expect(includesId(participants, user.id, (participant) => participant.member)).toBe(true);
    expect(includesId(participants, new Types.ObjectId(), (p) => p.member)).toBe(false);
  });
});

describe('findItemById', () => {
  it('should return the first item with the id', () => {
    expect(findItemById([user2, user], user._id)).toBe(user);
    expect(findItemById([user2, user], new Types.ObjectId())).toBeUndefined();
  });

  it('should read the id of each item with getId', () => {
    const participants = [{ member: user2._id, role: 'a' }, { member: user, role: 'b' }];
    expect(findItemById(participants, user.id, (p) => p.member)).toBe(participants[1]);
  });
});
