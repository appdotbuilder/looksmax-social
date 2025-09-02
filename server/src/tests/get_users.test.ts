import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { getUsers, getUserById, getUserByUsername } from '../handlers/get_users';

// Test user data
const testUsers = [
  {
    username: 'testuser1',
    email: 'user1@test.com',
    profile_picture_url: 'https://example.com/pic1.jpg',
    bio: 'Test user 1 bio'
  },
  {
    username: 'testuser2',
    email: 'user2@test.com',
    profile_picture_url: null,
    bio: null
  },
  {
    username: 'johnsmith',
    email: 'john@example.com',
    profile_picture_url: 'https://example.com/john.jpg',
    bio: 'Fitness enthusiast'
  }
];

describe('getUsers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('getUsers', () => {
    it('should return empty array when no users exist', async () => {
      const result = await getUsers();
      expect(result).toEqual([]);
    });

    it('should return all users from database', async () => {
      // Create test users
      await db.insert(usersTable)
        .values(testUsers)
        .execute();

      const result = await getUsers();

      expect(result).toHaveLength(3);
      expect(result[0].username).toEqual('testuser1');
      expect(result[0].email).toEqual('user1@test.com');
      expect(result[0].profile_picture_url).toEqual('https://example.com/pic1.jpg');
      expect(result[0].bio).toEqual('Test user 1 bio');
      expect(result[0].id).toBeDefined();
      expect(result[0].created_at).toBeInstanceOf(Date);
      expect(result[0].updated_at).toBeInstanceOf(Date);

      expect(result[1].username).toEqual('testuser2');
      expect(result[1].profile_picture_url).toBeNull();
      expect(result[1].bio).toBeNull();

      expect(result[2].username).toEqual('johnsmith');
    });

    it('should return users in insertion order', async () => {
      // Insert users one by one to ensure order
      for (const user of testUsers) {
        await db.insert(usersTable)
          .values(user)
          .execute();
      }

      const result = await getUsers();

      expect(result[0].username).toEqual('testuser1');
      expect(result[1].username).toEqual('testuser2');
      expect(result[2].username).toEqual('johnsmith');
    });
  });

  describe('getUserById', () => {
    let createdUserIds: number[];

    beforeEach(async () => {
      // Create test users and store their IDs
      const results = await db.insert(usersTable)
        .values(testUsers)
        .returning({ id: usersTable.id })
        .execute();

      createdUserIds = results.map(r => r.id);
    });

    it('should return null when user does not exist', async () => {
      const result = await getUserById(999999);
      expect(result).toBeNull();
    });

    it('should return user when found by ID', async () => {
      const result = await getUserById(createdUserIds[0]);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(createdUserIds[0]);
      expect(result!.username).toEqual('testuser1');
      expect(result!.email).toEqual('user1@test.com');
      expect(result!.profile_picture_url).toEqual('https://example.com/pic1.jpg');
      expect(result!.bio).toEqual('Test user 1 bio');
      expect(result!.created_at).toBeInstanceOf(Date);
      expect(result!.updated_at).toBeInstanceOf(Date);
    });

    it('should return correct user for different IDs', async () => {
      const result1 = await getUserById(createdUserIds[1]);
      const result2 = await getUserById(createdUserIds[2]);

      expect(result1!.username).toEqual('testuser2');
      expect(result1!.profile_picture_url).toBeNull();
      expect(result1!.bio).toBeNull();

      expect(result2!.username).toEqual('johnsmith');
      expect(result2!.bio).toEqual('Fitness enthusiast');
    });

    it('should handle negative ID gracefully', async () => {
      const result = await getUserById(-1);
      expect(result).toBeNull();
    });

    it('should handle zero ID gracefully', async () => {
      const result = await getUserById(0);
      expect(result).toBeNull();
    });
  });

  describe('getUserByUsername', () => {
    beforeEach(async () => {
      // Create test users
      await db.insert(usersTable)
        .values(testUsers)
        .execute();
    });

    it('should return null when user does not exist', async () => {
      const result = await getUserByUsername('nonexistent');
      expect(result).toBeNull();
    });

    it('should return user when found by username', async () => {
      const result = await getUserByUsername('testuser1');

      expect(result).not.toBeNull();
      expect(result!.username).toEqual('testuser1');
      expect(result!.email).toEqual('user1@test.com');
      expect(result!.profile_picture_url).toEqual('https://example.com/pic1.jpg');
      expect(result!.bio).toEqual('Test user 1 bio');
      expect(result!.id).toBeDefined();
      expect(result!.created_at).toBeInstanceOf(Date);
      expect(result!.updated_at).toBeInstanceOf(Date);
    });

    it('should return correct user for different usernames', async () => {
      const result1 = await getUserByUsername('testuser2');
      const result2 = await getUserByUsername('johnsmith');

      expect(result1!.username).toEqual('testuser2');
      expect(result1!.profile_picture_url).toBeNull();
      expect(result1!.bio).toBeNull();

      expect(result2!.username).toEqual('johnsmith');
      expect(result2!.bio).toEqual('Fitness enthusiast');
    });

    it('should be case sensitive', async () => {
      const result = await getUserByUsername('TestUser1');
      expect(result).toBeNull();
    });

    it('should handle empty string gracefully', async () => {
      const result = await getUserByUsername('');
      expect(result).toBeNull();
    });

    it('should handle special characters in username', async () => {
      // Create user with special characters
      await db.insert(usersTable)
        .values({
          username: 'user_with-special.chars',
          email: 'special@test.com',
          profile_picture_url: null,
          bio: null
        })
        .execute();

      const result = await getUserByUsername('user_with-special.chars');
      expect(result).not.toBeNull();
      expect(result!.username).toEqual('user_with-special.chars');
    });
  });

  describe('database integrity', () => {
    it('should maintain data consistency across multiple operations', async () => {
      // Insert users
      const insertResults = await db.insert(usersTable)
        .values(testUsers)
        .returning()
        .execute();

      // Get all users
      const allUsers = await getUsers();
      expect(allUsers).toHaveLength(3);

      // Get each user by ID and verify consistency
      for (const insertedUser of insertResults) {
        const userById = await getUserById(insertedUser.id);
        const userByUsername = await getUserByUsername(insertedUser.username);

        expect(userById).not.toBeNull();
        expect(userByUsername).not.toBeNull();
        
        // All three methods should return the same data
        expect(userById!.id).toEqual(insertedUser.id);
        expect(userByUsername!.id).toEqual(insertedUser.id);
        expect(userById!.username).toEqual(userByUsername!.username);
        expect(userById!.email).toEqual(userByUsername!.email);
      }
    });
  });
});