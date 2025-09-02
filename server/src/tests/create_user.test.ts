import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { createUser } from '../handlers/create_user';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateUserInput = {
  username: 'testuser',
  email: 'test@example.com',
  profile_picture_url: 'https://example.com/profile.jpg',
  bio: 'This is a test bio'
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a user with all fields', async () => {
    const result = await createUser(testInput);

    // Basic field validation
    expect(result.username).toEqual('testuser');
    expect(result.email).toEqual('test@example.com');
    expect(result.profile_picture_url).toEqual('https://example.com/profile.jpg');
    expect(result.bio).toEqual('This is a test bio');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a user with null optional fields', async () => {
    const inputWithNulls: CreateUserInput = {
      username: 'testnulls',
      email: 'nulls@example.com',
      profile_picture_url: null,
      bio: null
    };

    const result = await createUser(inputWithNulls);

    expect(result.username).toEqual('testnulls');
    expect(result.email).toEqual('nulls@example.com');
    expect(result.profile_picture_url).toBeNull();
    expect(result.bio).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save user to database', async () => {
    const result = await createUser(testInput);

    // Query using proper drizzle syntax
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].username).toEqual('testuser');
    expect(users[0].email).toEqual('test@example.com');
    expect(users[0].profile_picture_url).toEqual('https://example.com/profile.jpg');
    expect(users[0].bio).toEqual('This is a test bio');
    expect(users[0].created_at).toBeInstanceOf(Date);
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create multiple users with different usernames', async () => {
    const user1Input: CreateUserInput = {
      username: 'user1',
      email: 'user1@example.com',
      profile_picture_url: 'https://example.com/user1.jpg',
      bio: 'User 1 bio'
    };

    const user2Input: CreateUserInput = {
      username: 'user2',
      email: 'user2@example.com',
      profile_picture_url: 'https://example.com/user2.jpg',
      bio: 'User 2 bio'
    };

    const result1 = await createUser(user1Input);
    const result2 = await createUser(user2Input);

    expect(result1.username).toEqual('user1');
    expect(result2.username).toEqual('user2');
    expect(result1.id).not.toEqual(result2.id);

    // Verify both are in database
    const allUsers = await db.select().from(usersTable).execute();
    expect(allUsers).toHaveLength(2);
    
    const usernames = allUsers.map(user => user.username).sort();
    expect(usernames).toEqual(['user1', 'user2']);
  });

  it('should handle long bio text correctly', async () => {
    const longBioInput: CreateUserInput = {
      username: 'longbiouser',
      email: 'longbio@example.com',
      profile_picture_url: null,
      bio: 'A'.repeat(500) // Maximum length bio
    };

    const result = await createUser(longBioInput);

    expect(result.bio).toHaveLength(500);
    expect(result.bio).toEqual('A'.repeat(500));
  });

  it('should throw error for duplicate username', async () => {
    await createUser(testInput);

    const duplicateInput: CreateUserInput = {
      username: 'testuser', // Same username
      email: 'different@example.com',
      profile_picture_url: null,
      bio: null
    };

    await expect(createUser(duplicateInput)).rejects.toThrow(/duplicate key value violates unique constraint/i);
  });

  it('should throw error for duplicate email', async () => {
    await createUser(testInput);

    const duplicateEmailInput: CreateUserInput = {
      username: 'differentuser',
      email: 'test@example.com', // Same email
      profile_picture_url: null,
      bio: null
    };

    await expect(createUser(duplicateEmailInput)).rejects.toThrow(/duplicate key value violates unique constraint/i);
  });
});