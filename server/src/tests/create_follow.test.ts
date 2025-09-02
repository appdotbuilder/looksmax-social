import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, followsTable } from '../db/schema';
import { type CreateFollowInput } from '../schema';
import { createFollow, removeFollow } from '../handlers/create_follow';
import { eq, and } from 'drizzle-orm';

// Test users to create for follow relationships
const testUser1 = {
  username: 'follower_user',
  email: 'follower@test.com',
  profile_picture_url: null,
  bio: null
};

const testUser2 = {
  username: 'following_user',
  email: 'following@test.com',
  profile_picture_url: 'https://example.com/profile.jpg',
  bio: 'A test user to be followed'
};

describe('createFollow', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let userId1: number;
  let userId2: number;

  beforeEach(async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();
    
    userId1 = users[0].id;
    userId2 = users[1].id;
  });

  it('should create a follow relationship', async () => {
    const input: CreateFollowInput = {
      follower_id: userId1,
      following_id: userId2
    };

    const result = await createFollow(input);

    // Verify return values
    expect(result.follower_id).toEqual(userId1);
    expect(result.following_id).toEqual(userId2);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save follow relationship to database', async () => {
    const input: CreateFollowInput = {
      follower_id: userId1,
      following_id: userId2
    };

    const result = await createFollow(input);

    // Verify it was saved to database
    const follows = await db.select()
      .from(followsTable)
      .where(eq(followsTable.id, result.id))
      .execute();

    expect(follows).toHaveLength(1);
    expect(follows[0].follower_id).toEqual(userId1);
    expect(follows[0].following_id).toEqual(userId2);
    expect(follows[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error when follower user does not exist', async () => {
    const input: CreateFollowInput = {
      follower_id: 99999, // Non-existent user
      following_id: userId2
    };

    await expect(createFollow(input)).rejects.toThrow(/follower user does not exist/i);
  });

  it('should throw error when following user does not exist', async () => {
    const input: CreateFollowInput = {
      follower_id: userId1,
      following_id: 99999 // Non-existent user
    };

    await expect(createFollow(input)).rejects.toThrow(/following user does not exist/i);
  });

  it('should throw error when user tries to follow themselves', async () => {
    const input: CreateFollowInput = {
      follower_id: userId1,
      following_id: userId1 // Same user
    };

    await expect(createFollow(input)).rejects.toThrow(/cannot follow themselves/i);
  });

  it('should throw error when follow relationship already exists', async () => {
    const input: CreateFollowInput = {
      follower_id: userId1,
      following_id: userId2
    };

    // Create the relationship first time
    await createFollow(input);

    // Try to create it again
    await expect(createFollow(input)).rejects.toThrow(/already exists/i);
  });

  it('should allow different users to follow the same user', async () => {
    // Create a third user
    const thirdUser = await db.insert(usersTable)
      .values({
        username: 'third_user',
        email: 'third@test.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();

    const userId3 = thirdUser[0].id;

    // Both user1 and user3 follow user2
    const input1: CreateFollowInput = {
      follower_id: userId1,
      following_id: userId2
    };

    const input2: CreateFollowInput = {
      follower_id: userId3,
      following_id: userId2
    };

    const result1 = await createFollow(input1);
    const result2 = await createFollow(input2);

    expect(result1.following_id).toEqual(userId2);
    expect(result2.following_id).toEqual(userId2);
    expect(result1.follower_id).toEqual(userId1);
    expect(result2.follower_id).toEqual(userId3);
  });

  it('should allow user to follow multiple different users', async () => {
    // Create a third user
    const thirdUser = await db.insert(usersTable)
      .values({
        username: 'third_user',
        email: 'third@test.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();

    const userId3 = thirdUser[0].id;

    // User1 follows both user2 and user3
    const input1: CreateFollowInput = {
      follower_id: userId1,
      following_id: userId2
    };

    const input2: CreateFollowInput = {
      follower_id: userId1,
      following_id: userId3
    };

    const result1 = await createFollow(input1);
    const result2 = await createFollow(input2);

    expect(result1.follower_id).toEqual(userId1);
    expect(result2.follower_id).toEqual(userId1);
    expect(result1.following_id).toEqual(userId2);
    expect(result2.following_id).toEqual(userId3);
  });
});

describe('removeFollow', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let userId1: number;
  let userId2: number;

  beforeEach(async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();
    
    userId1 = users[0].id;
    userId2 = users[1].id;
  });

  it('should remove an existing follow relationship', async () => {
    // First create a follow relationship
    const input: CreateFollowInput = {
      follower_id: userId1,
      following_id: userId2
    };

    await createFollow(input);

    // Verify it exists
    const existingFollows = await db.select()
      .from(followsTable)
      .where(
        and(
          eq(followsTable.follower_id, userId1),
          eq(followsTable.following_id, userId2)
        )
      )
      .execute();

    expect(existingFollows).toHaveLength(1);

    // Remove the follow relationship
    const result = await removeFollow(userId1, userId2);

    expect(result).toBe(true);

    // Verify it was removed from database
    const remainingFollows = await db.select()
      .from(followsTable)
      .where(
        and(
          eq(followsTable.follower_id, userId1),
          eq(followsTable.following_id, userId2)
        )
      )
      .execute();

    expect(remainingFollows).toHaveLength(0);
  });

  it('should return false when removing non-existent follow relationship', async () => {
    // Try to remove a follow that doesn't exist
    const result = await removeFollow(userId1, userId2);

    expect(result).toBe(false);
  });

  it('should only remove the specified follow relationship', async () => {
    // Create a third user
    const thirdUser = await db.insert(usersTable)
      .values({
        username: 'third_user',
        email: 'third@test.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();

    const userId3 = thirdUser[0].id;

    // Create multiple follow relationships
    await createFollow({ follower_id: userId1, following_id: userId2 });
    await createFollow({ follower_id: userId1, following_id: userId3 });
    await createFollow({ follower_id: userId2, following_id: userId3 });

    // Remove only one specific relationship
    const result = await removeFollow(userId1, userId2);

    expect(result).toBe(true);

    // Verify only the specified relationship was removed
    const allFollows = await db.select()
      .from(followsTable)
      .execute();

    expect(allFollows).toHaveLength(2);

    // Check that the removed relationship is gone
    const removedFollow = await db.select()
      .from(followsTable)
      .where(
        and(
          eq(followsTable.follower_id, userId1),
          eq(followsTable.following_id, userId2)
        )
      )
      .execute();

    expect(removedFollow).toHaveLength(0);

    // Check that other relationships still exist
    const remainingFollow1 = await db.select()
      .from(followsTable)
      .where(
        and(
          eq(followsTable.follower_id, userId1),
          eq(followsTable.following_id, userId3)
        )
      )
      .execute();

    expect(remainingFollow1).toHaveLength(1);
  });
});