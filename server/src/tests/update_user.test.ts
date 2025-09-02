import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type UpdateUserInput, type CreateUserInput } from '../schema';
import { updateUser } from '../handlers/update_user';
import { eq } from 'drizzle-orm';

// Test input for creating a user
const createUserInput: CreateUserInput = {
  username: 'testuser',
  email: 'test@example.com',
  profile_picture_url: 'https://example.com/pic.jpg',
  bio: 'Original bio'
};

describe('updateUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;

  beforeEach(async () => {
    // Create a test user before each test
    const result = await db.insert(usersTable)
      .values({
        username: createUserInput.username,
        email: createUserInput.email,
        profile_picture_url: createUserInput.profile_picture_url,
        bio: createUserInput.bio
      })
      .returning()
      .execute();
    
    testUserId = result[0].id;
  });

  it('should update user username', async () => {
    const updateInput: UpdateUserInput = {
      id: testUserId,
      username: 'updateduser'
    };

    const result = await updateUser(updateInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(testUserId);
    expect(result!.username).toEqual('updateduser');
    expect(result!.email).toEqual(createUserInput.email);
    expect(result!.profile_picture_url).toEqual(createUserInput.profile_picture_url);
    expect(result!.bio).toEqual(createUserInput.bio);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should update user profile picture URL', async () => {
    const updateInput: UpdateUserInput = {
      id: testUserId,
      profile_picture_url: 'https://example.com/newpic.jpg'
    };

    const result = await updateUser(updateInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(testUserId);
    expect(result!.username).toEqual(createUserInput.username);
    expect(result!.profile_picture_url).toEqual('https://example.com/newpic.jpg');
    expect(result!.bio).toEqual(createUserInput.bio);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should update user bio', async () => {
    const updateInput: UpdateUserInput = {
      id: testUserId,
      bio: 'Updated bio content'
    };

    const result = await updateUser(updateInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(testUserId);
    expect(result!.username).toEqual(createUserInput.username);
    expect(result!.bio).toEqual('Updated bio content');
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should update multiple fields at once', async () => {
    const updateInput: UpdateUserInput = {
      id: testUserId,
      username: 'multiupdate',
      profile_picture_url: 'https://example.com/multi.jpg',
      bio: 'Multi-field update'
    };

    const result = await updateUser(updateInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(testUserId);
    expect(result!.username).toEqual('multiupdate');
    expect(result!.profile_picture_url).toEqual('https://example.com/multi.jpg');
    expect(result!.bio).toEqual('Multi-field update');
    expect(result!.email).toEqual(createUserInput.email);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should set profile picture URL to null', async () => {
    const updateInput: UpdateUserInput = {
      id: testUserId,
      profile_picture_url: null
    };

    const result = await updateUser(updateInput);

    expect(result).not.toBeNull();
    expect(result!.profile_picture_url).toBeNull();
    expect(result!.username).toEqual(createUserInput.username);
    expect(result!.bio).toEqual(createUserInput.bio);
  });

  it('should set bio to null', async () => {
    const updateInput: UpdateUserInput = {
      id: testUserId,
      bio: null
    };

    const result = await updateUser(updateInput);

    expect(result).not.toBeNull();
    expect(result!.bio).toBeNull();
    expect(result!.username).toEqual(createUserInput.username);
    expect(result!.profile_picture_url).toEqual(createUserInput.profile_picture_url);
  });

  it('should persist changes in database', async () => {
    const updateInput: UpdateUserInput = {
      id: testUserId,
      username: 'persisttest',
      bio: 'Persistence test'
    };

    await updateUser(updateInput);

    // Verify changes are persisted in database
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, testUserId))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].username).toEqual('persisttest');
    expect(users[0].bio).toEqual('Persistence test');
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return null for non-existent user', async () => {
    const updateInput: UpdateUserInput = {
      id: 99999, // Non-existent ID
      username: 'nonexistent'
    };

    const result = await updateUser(updateInput);

    expect(result).toBeNull();
  });

  it('should update updated_at timestamp', async () => {
    // Get original timestamp
    const originalUser = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, testUserId))
      .execute();

    const originalTimestamp = originalUser[0].updated_at;

    // Wait a small amount to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const updateInput: UpdateUserInput = {
      id: testUserId,
      username: 'timestamptest'
    };

    const result = await updateUser(updateInput);

    expect(result).not.toBeNull();
    expect(result!.updated_at).toBeInstanceOf(Date);
    expect(result!.updated_at.getTime()).toBeGreaterThan(originalTimestamp.getTime());
  });
});