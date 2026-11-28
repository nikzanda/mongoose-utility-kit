import Customer, {
  CustomerInstance,
  ICustomer,
  ICustomerVirtuals,
} from './initializers/models/customer';
import Comment from './initializers/models/comment';
import Tag from './initializers/models/tag';
import User, { IUser, IUserVirtuals, UserHydratedDocument } from './initializers/models/user';

let user: UserHydratedDocument;
let customer: CustomerInstance;
let customer2: CustomerInstance;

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

  await Tag.create([
    { _id: 'tag-a', name: 'A' },
    { _id: 'tag-b', name: 'B' },
  ]);

  customer = await Customer.create({
    name: 'ACME',
    tags: ['tag-a'],
  });

  customer2 = await Customer.create({
    name: 'Beta',
    tags: ['tag-a', 'tag-b'],
  });

  await Comment.create({
    user,
    text: 'post comment',
  });
});

describe('toMap', () => {
  it('should return a map with the found documents', async () => {
    const users = await User
      .find()
      .toMap();
    expect(users).toBeTruthy();
    expect(users.has(user._id.toString())).toBe(true);
    expect(users.get(user._id.toString())!).toBeInstanceOf(User);
  });

  it('should return a map with lean documents', async () => {
    const users = await User
      .find()
      .lean()
      .toMap();
    expect(users).toBeTruthy();
    expect(users.has(user._id.toString())).toBe(true);
    expect(users.get(user._id.toString())!).not.toBeInstanceOf(User);
  });

  it('should return a map with lean documents and virtuals', async () => {
    const users = await User
      .find()
      .lean<(IUser & IUserVirtuals)[]>({ virtuals: true })
      .toMap();
    expect(users).toBeTruthy();
    expect(users.has(user._id.toString())).toBe(true);
    expect(users.get(user._id.toString())!.fullName).toBeTruthy();
    expect(users.get(user._id.toString())!).not.toBeInstanceOf(User);
  });

  it('should return an empty map if no documents are found', async () => {
    const users = await User
      .find({ email: 'non-existent@email.com' })
      .toMap();
    expect(users).toBeTruthy();
    expect(users.size).toBe(0);
  });

  it('should return hydrated documents of a model whose only virtual is id', async () => {
    const customers = await Customer
      .find({ _id: { $in: [customer.id] } })
      .toMap();
    expect(customers.size).toBe(1);
    expect(customers.get(customer.id)).toBeInstanceOf(Customer);
  });

  it('should return lean documents with virtuals of a model whose only virtual is id', async () => {
    const customers = await Customer
      .find()
      .lean<(ICustomer & ICustomerVirtuals)[]>({ virtuals: true })
      .toMap();
    expect(customers.get(customer.id)!.id).toBe(customer.id);
    expect(customers.get(customer.id)).not.toBeInstanceOf(Customer);
  });

  it('should key the documents of a model without virtuals by their string ids', async () => {
    const tags = await Tag
      .find()
      .toMap();
    expect([...tags.keys()].sort()).toEqual(['tag-a', 'tag-b']);
    expect(tags.get('tag-a')).toBeInstanceOf(Tag);
  });

  it('should return projected documents when the projection keeps _id', async () => {
    const users = await User
      .find({}, { name: 1 })
      .lean()
      .toMap();
    const result = users.get(user._id.toString())!;
    expect(result.name).toBe(user.name);
    expect(result).not.toHaveProperty('email');
  });

  it('should reject with a clear error when the projection excludes _id', async () => {
    await expect(User.find({}, { _id: 0, name: 1 }).lean().toMap())
      .rejects.toThrow('toMap(): found a document without _id');
    await expect(User.find({}, { _id: 0, name: 1 }).toMap())
      .rejects.toThrow('toMap(): found a document without _id');
    // A string projection: with an object literal, Mongoose 9 already rejects
    // `findOne({}, { _id: 0 }).toMap()` at compile time, because the projected type has no `_id`
    await expect(User.findOne({}).select('-_id name').toMap())
      .rejects.toThrow('toMap(): found a document without _id');
  });

  it('should return a map with one entry for findOne() and findById()', async () => {
    const users = await User
      .findOne({ email: user.email })
      .toMap();
    expect(users.size).toBe(1);
    expect(users.get(user._id.toString())).toBeInstanceOf(User);

    const leanUsers = await User
      .findById(user._id)
      .lean()
      .toMap();
    expect(leanUsers.size).toBe(1);
    expect(leanUsers.get(user._id.toString())).not.toBeInstanceOf(User);
  });

  it('should return an empty map if findOne() finds nothing', async () => {
    const users = await User
      .findOne({ email: 'non-existent@email.com' })
      .toMap();
    expect(users.size).toBe(0);
  });

  it('should reject on queries other than find(), findOne() and findById()', async () => {
    await expect(User.findOneAndUpdate({ _id: user._id }, { name: user.name }).toMap())
      .rejects.toThrow('toMap() supports only find(), findOne() and findById() queries, got findOneAndUpdate()');
  });
});

describe('toRecords', () => {
  it('should return a map with the found documents', async () => {
    const users = await User
      .find()
      .toRecords();
    expect(users).toBeTruthy();
    expect(users[user.id]).toBeInstanceOf(User);
  });

  it('should return a map with lean documents', async () => {
    const users = await User
      .find()
      .lean()
      .toRecords();
    expect(users).toBeTruthy();
    expect(users[user._id.toString()]).not.toBeInstanceOf(User);
  });

  it('should return a map with lean documents and virtuals', async () => {
    const users = await User
      .find()
      .lean<(IUser & IUserVirtuals)[]>({ virtuals: true })
      .toRecords();
    expect(users).toBeTruthy();
    expect(users[user._id.toString()].fullName).toBeTruthy();
    expect(users[user._id.toString()]).not.toBeInstanceOf(User);
  });

  it('should return an empty map if no documents are found', async () => {
    const users = await User
      .find({ email: 'non-existent@email.com' })
      .toRecords();
    expect(users).toBeTruthy();
    expect(Object.keys(users)).toHaveLength(0);
  });

  it('should return hydrated documents of a model whose only virtual is id', async () => {
    const customers = await Customer
      .find()
      .toRecords();
    expect(customers[customer.id]).toBeInstanceOf(Customer);
  });

  it('should key the documents of a model without virtuals by their string ids', async () => {
    const tags = await Tag
      .find()
      .toRecords();
    expect(Object.keys(tags).sort()).toEqual(['tag-a', 'tag-b']);
    expect(tags['tag-a']).toBeInstanceOf(Tag);
  });

  it('should reject with a clear error when the projection excludes _id', async () => {
    await expect(User.find({}, { _id: 0, name: 1 }).lean().toRecords())
      .rejects.toThrow('toRecords(): found a document without _id');
  });

  it('should return a record with one entry for findOne()', async () => {
    const users = await User
      .findOne({ email: user.email })
      .toRecords();
    expect(Object.keys(users)).toEqual([user.id]);
    expect(users[user.id]).toBeInstanceOf(User);
  });

  it('should return an empty record if findOne() finds nothing', async () => {
    const users = await User
      .findOne({ email: 'non-existent@email.com' })
      .toRecords();
    expect(users).toEqual({});
  });

  it('should reject on queries other than find(), findOne() and findById()', async () => {
    await expect(User.findOneAndDelete({ email: 'non-existent@email.com' }).toRecords())
      .rejects.toThrow('toRecords() supports only find(), findOne() and findById() queries, got findOneAndDelete()');
  });
});

describe('toMap with a key', () => {
  it('should key the documents by a path', async () => {
    const users = await User
      .find()
      .toMap('email');
    expect(users.get(user.email)).toBeInstanceOf(User);
  });

  it('should key the documents by a function', async () => {
    const users = await User
      .find()
      .lean()
      .toMap((doc) => `${doc.name} ${doc.surname}`);
    expect(users.get('Nicolò Zandarin')!._id.toString()).toBe(user.id);
  });

  it('should key the documents by a reference, populated or not', async () => {
    const comments = await Comment
      .find()
      .toMap('user');
    expect([...comments.keys()]).toEqual([user.id]);

    const populated = await Comment
      .find()
      .populate('user')
      .toMap('user');
    expect([...populated.keys()]).toEqual([user.id]);
  });

  it('should leave out the documents whose key is null or undefined', async () => {
    const users = await User
      .find()
      .toMap(() => undefined);
    expect(users.size).toBe(0);
  });

  it('should keep the last document of a duplicate key', async () => {
    const tags = await Tag
      .find()
      .sort({ _id: 1 })
      .toMap(() => 'same');
    expect(tags.size).toBe(1);
    expect(tags.get('same')!._id).toBe('tag-b');
  });

  it('should key the result of findOne()', async () => {
    const users = await User
      .findOne({ email: user.email })
      .toMap('email');
    expect([...users.keys()]).toEqual([user.email]);
  });

  it('should throw for a key that is neither a path nor a function', () => {
    expect(() => User.find().toMap(42 as any)).toThrow(TypeError);
  });
});

describe('toRecords with a key', () => {
  it('should key the documents by a path', async () => {
    const users = await User
      .find()
      .toRecords('email');
    expect(users[user.email]).toBeInstanceOf(User);
  });
});

describe('toGroupedMap', () => {
  it('should group the documents by an array of references', async () => {
    const customers = await Customer
      .find()
      .sort({ name: 1 })
      .toGroupedMap('tags');
    expect(customers.get('tag-a')!.map((doc) => doc.id)).toEqual([customer.id, customer2.id]);
    expect(customers.get('tag-b')!.map((doc) => doc.id)).toEqual([customer2.id]);
    expect(customers.get('tag-a')![0]).toBeInstanceOf(Customer);
  });

  it('should create the requested groups in advance, in their order', async () => {
    const customers = await Customer
      .find({ tags: { $in: ['tag-b', 'tag-c'] } })
      .toGroupedMap('tags', { keys: ['tag-c', 'tag-b'] });
    expect([...customers.keys()]).toEqual(['tag-c', 'tag-b', 'tag-a']);
    expect(customers.get('tag-c')).toEqual([]);
  });

  it('should group by a function, once per key, leaving out null keys', async () => {
    const tags = await Tag
      .find()
      .lean()
      .toGroupedMap((doc) => (doc._id === 'tag-a' ? ['x', 'x', null] : null));
    expect([...tags.keys()]).toEqual(['x']);
    expect(tags.get('x')!.map((doc) => doc._id)).toEqual(['tag-a']);
  });

  it('should group by a reference, populated or not', async () => {
    const comments = await Comment
      .find()
      .populate('user')
      .toGroupedMap('user');
    expect([...comments.keys()]).toEqual([user.id]);
  });

  it('should throw without a key', () => {
    expect(() => (Customer.find() as any).toGroupedMap()).toThrow(TypeError);
  });

  it('should reject on queries other than find(), findOne() and findById()', async () => {
    await expect((Customer.findOneAndDelete({ name: 'none' }) as any).toGroupedMap('tags'))
      .rejects.toThrow('toGroupedMap() supports only find(), findOne() and findById() queries, got findOneAndDelete()');
  });
});
