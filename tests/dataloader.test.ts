import { Types } from 'mongoose';
import {
  createByFieldLoader,
  createByIdLoader,
  createManyByFieldLoader,
  loadPopulated,
} from '../src/dataloader';
import Comment from './initializers/models/comment';
import Customer, { CustomerInstance } from './initializers/models/customer';
import Tag from './initializers/models/tag';
import User, { UserHydratedDocument } from './initializers/models/user';

let user: UserHydratedDocument;
let user2: UserHydratedDocument;
let customer: CustomerInstance;
let customer2: CustomerInstance;

const address = {
  streetAddress: '',
  postalCode: '',
  city: '',
  province: '',
  country: 'Italy',
};

beforeAll(async () => {
  user = await User.create({
    name: 'Nicolò',
    surname: 'Zandarin',
    email: 'nicolo.zandarin@email.com',
    password: 'password',
    address,
  });
  user2 = await User.create({
    name: 'Mario',
    surname: 'Rossi',
    email: 'mario.rossi@email.com',
    password: 'password2',
    address,
  });
  await Tag.create([
    { _id: 'tag-a', name: 'A' },
    { _id: 'tag-b', name: 'B' },
  ]);
  customer = await Customer.create({ name: 'ACME', tags: ['tag-a'] });
  customer2 = await Customer.create({ name: 'Beta', tags: ['tag-a', 'tag-b'] });
  await Comment.create({ user, text: 'post comment' });
});

describe('createByIdLoader', () => {
  it('should batch the keys of a tick into a single query, in the order of the keys', async () => {
    const find = jest.spyOn(User, 'find');
    try {
      const loader = createByIdLoader(User);
      const missingId = new Types.ObjectId();
      const result = await Promise.all([
        loader.load(user2.id),
        loader.load(missingId),
        loader.load(user._id),
      ]);
      expect(result.map((u) => u?.id ?? null)).toEqual([user2.id, null, user.id]);
      expect(result[0]).toBeInstanceOf(User);
      expect(find).toHaveBeenCalledTimes(1);
    }
    finally {
      find.mockRestore();
    }
  });

  it('should cache ObjectId, string and uppercase keys of the same id together', async () => {
    const find = jest.spyOn(User, 'find');
    try {
      const loader = createByIdLoader(User);
      const [a, b, c] = await Promise.all([
        loader.load(user._id),
        loader.load(user.id),
        loader.load(user.id.toUpperCase()),
      ]);
      expect(a).toBe(b);
      expect(b).toBe(c);
      expect(find).toHaveBeenCalledTimes(1);
      await loader.load(user.id);
      expect(find).toHaveBeenCalledTimes(1);
    }
    finally {
      find.mockRestore();
    }
  });

  it('should reject with the error of onMissing', async () => {
    const loader = createByIdLoader(User, { onMissing: () => new Error('User not found') });
    await expect(loader.load(new Types.ObjectId())).rejects.toThrow('User not found');
    await expect(loader.load(user.id)).resolves.toBeInstanceOf(User);
  });

  it('should add the filter to every query', async () => {
    const loader = createByIdLoader(User, { filter: { email: user.email } });
    const [found, filtered] = await Promise.all([loader.load(user.id), loader.load(user2.id)]);
    expect(found?.id).toBe(user.id);
    expect(filtered).toBeNull();
  });

  it('should find documents with string ids', async () => {
    const loader = createByIdLoader(Tag);
    await expect(loader.load('tag-b')).resolves.toMatchObject({ _id: 'tag-b' });
  });

  it('should pass the DataLoader options', async () => {
    const find = jest.spyOn(User, 'find');
    try {
      const loader = createByIdLoader(User, { dataLoader: { cache: false } });
      await loader.load(user.id);
      await loader.load(user.id);
      expect(find).toHaveBeenCalledTimes(2);
    }
    finally {
      find.mockRestore();
    }
  });

  it('should throw for a key that is not an id', () => {
    const loader = createByIdLoader(User);
    expect(() => loader.load({} as any)).toThrow(TypeError);
  });
});

describe('createByFieldLoader', () => {
  it('should find the documents by the value of a path', async () => {
    const loader = createByFieldLoader(User, 'email');
    const [found, missing] = await Promise.all([
      loader.load(user2.email),
      loader.load('nobody@email.com'),
    ]);
    expect(found?.id).toBe(user2.id);
    expect(missing).toBeNull();
  });

  it('should find the documents by a reference', async () => {
    const loader = createByFieldLoader(Comment, 'user', { onMissing: () => new Error('No comment') });
    await expect(loader.load(user._id)).resolves.toBeInstanceOf(Comment);
    await expect(loader.load(user2.id)).rejects.toThrow('No comment');
  });
});

describe('createManyByFieldLoader', () => {
  it('should group the documents by each element of an array path', async () => {
    const find = jest.spyOn(Customer, 'find');
    try {
      const loader = createManyByFieldLoader(Customer, 'tags');
      const [tagA, tagB, tagC] = await Promise.all([
        loader.load('tag-a'),
        loader.load('tag-b'),
        loader.load('tag-c'),
      ]);
      expect(tagA.map((c) => c.id).sort()).toEqual([customer.id, customer2.id].sort());
      expect(tagB.map((c) => c.id)).toEqual([customer2.id]);
      expect(tagC).toEqual([]);
      expect(tagA[0]).toBeInstanceOf(Customer);
      expect(find).toHaveBeenCalledTimes(1);
    }
    finally {
      find.mockRestore();
    }
  });

  it('should group the documents by a reference', async () => {
    const loader = createManyByFieldLoader(Comment, 'user');
    const [comments, none] = await Promise.all([loader.load(user._id), loader.load(user2.id)]);
    expect(comments).toHaveLength(1);
    expect(none).toEqual([]);
  });
});

describe('loadPopulated', () => {
  it('should return a populated document without loading it', async () => {
    const comment = await Comment
      .findOne()
      .populate('user')
      .orFail();
    const loader = { load: jest.fn() };
    await expect(loadPopulated(comment.user, loader)).resolves.toBe(comment.user);
    expect(loader.load).not.toHaveBeenCalled();
  });

  it('should load a reference that is not populated', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    const result = await loadPopulated(comment.user, createByIdLoader(User));
    expect(result?.id).toBe(user.id);
  });

  it('should return a hydrated populated document as is when the model is given', async () => {
    const comment = await Comment
      .findOne()
      .populate('user')
      .orFail();
    const find = jest.spyOn(User, 'find');
    try {
      const loader = createByIdLoader(User);
      const load = jest.spyOn(loader, 'load');
      await expect(loadPopulated(comment.user, loader, User)).resolves.toBe(comment.user);
      expect(load).not.toHaveBeenCalled();
      expect(find).not.toHaveBeenCalled();
    }
    finally {
      find.mockRestore();
    }
  });

  it('should load a lean populated document again by id when the model is given', async () => {
    const comment = await Comment
      .findOne()
      .populate('user')
      .lean()
      .orFail();
    const loader = createByIdLoader(User);
    const load = jest.spyOn(loader, 'load');
    const result = await loadPopulated(comment.user, loader, User);
    expect(load).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledWith(user.id);
    expect(result).toBeInstanceOf(User);
    expect(result).not.toBe(comment.user);
    expect(result?.id).toBe(user.id);
  });

  it('should load a reference that is not populated when the model is given', async () => {
    const comment = await Comment
      .findOne()
      .orFail();
    const result = await loadPopulated(comment.user, createByIdLoader(User), User);
    expect(result).toBeInstanceOf(User);
    expect(result?.id).toBe(user.id);
  });

  it('should reject for a missing reference', async () => {
    await expect(loadPopulated(undefined as any, createByIdLoader(User)))
      .rejects.toThrow('Expected a populated document or ObjectId, got: undefined');
  });
});
