import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, postsTable, likesTable } from '../db/schema';
import { type CreateLikeInput } from '../schema';
import { createLike, removeLike } from '../handlers/create_like';
import { eq, and } from 'drizzle-orm';

describe('createLike', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;
  let testPostId: number;

  beforeEach(async () => {
    // Create a test user
    const user = await db.insert(usersTable)
      .values({
        username: 'testuser',
        email: 'test@example.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();
    testUserId = user[0].id;

    // Create a test post
    const post = await db.insert(postsTable)
      .values({
        user_id: testUserId,
        content: 'Test post content',
        image_urls: null
      })
      .returning()
      .execute();
    testPostId = post[0].id;
  });

  const testInput: CreateLikeInput = {
    post_id: 0, // Will be set in beforeEach
    user_id: 0  // Will be set in beforeEach
  };

  it('should create a like successfully', async () => {
    const input = {
      post_id: testPostId,
      user_id: testUserId
    };

    const result = await createLike(input);

    expect(result.id).toBeDefined();
    expect(result.post_id).toEqual(testPostId);
    expect(result.user_id).toEqual(testUserId);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save like to database', async () => {
    const input = {
      post_id: testPostId,
      user_id: testUserId
    };

    const result = await createLike(input);

    // Query the database to verify the like was saved
    const likes = await db.select()
      .from(likesTable)
      .where(eq(likesTable.id, result.id))
      .execute();

    expect(likes).toHaveLength(1);
    expect(likes[0].post_id).toEqual(testPostId);
    expect(likes[0].user_id).toEqual(testUserId);
    expect(likes[0].created_at).toBeInstanceOf(Date);
  });

  it('should prevent duplicate likes', async () => {
    const input = {
      post_id: testPostId,
      user_id: testUserId
    };

    // Create first like
    await createLike(input);

    // Attempt to create duplicate like
    await expect(createLike(input))
      .rejects
      .toThrow(/already liked this post/i);
  });

  it('should throw error for non-existent user', async () => {
    const input = {
      post_id: testPostId,
      user_id: 99999 // Non-existent user ID
    };

    await expect(createLike(input))
      .rejects
      .toThrow(/user with id 99999 not found/i);
  });

  it('should throw error for non-existent post', async () => {
    const input = {
      post_id: 99999, // Non-existent post ID
      user_id: testUserId
    };

    await expect(createLike(input))
      .rejects
      .toThrow(/post with id 99999 not found/i);
  });

  it('should allow different users to like the same post', async () => {
    // Create another test user
    const user2 = await db.insert(usersTable)
      .values({
        username: 'testuser2',
        email: 'test2@example.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();

    const input1 = {
      post_id: testPostId,
      user_id: testUserId
    };

    const input2 = {
      post_id: testPostId,
      user_id: user2[0].id
    };

    // Both likes should succeed
    const result1 = await createLike(input1);
    const result2 = await createLike(input2);

    expect(result1.id).toBeDefined();
    expect(result2.id).toBeDefined();
    expect(result1.id).not.toEqual(result2.id);

    // Verify both likes exist in database
    const likes = await db.select()
      .from(likesTable)
      .where(eq(likesTable.post_id, testPostId))
      .execute();

    expect(likes).toHaveLength(2);
  });
});

describe('removeLike', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;
  let testPostId: number;
  let testLikeId: number;

  beforeEach(async () => {
    // Create a test user
    const user = await db.insert(usersTable)
      .values({
        username: 'testuser',
        email: 'test@example.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();
    testUserId = user[0].id;

    // Create a test post
    const post = await db.insert(postsTable)
      .values({
        user_id: testUserId,
        content: 'Test post content',
        image_urls: null
      })
      .returning()
      .execute();
    testPostId = post[0].id;

    // Create a test like
    const like = await db.insert(likesTable)
      .values({
        post_id: testPostId,
        user_id: testUserId
      })
      .returning()
      .execute();
    testLikeId = like[0].id;
  });

  it('should remove like successfully', async () => {
    const result = await removeLike(testPostId, testUserId);

    expect(result).toBe(true);

    // Verify like was removed from database
    const likes = await db.select()
      .from(likesTable)
      .where(eq(likesTable.id, testLikeId))
      .execute();

    expect(likes).toHaveLength(0);
  });

  it('should throw error when like does not exist', async () => {
    // First remove the existing like
    await removeLike(testPostId, testUserId);

    // Try to remove again
    await expect(removeLike(testPostId, testUserId))
      .rejects
      .toThrow(/like not found/i);
  });

  it('should throw error for non-existent user-post combination', async () => {
    await expect(removeLike(testPostId, 99999))
      .rejects
      .toThrow(/like not found/i);

    await expect(removeLike(99999, testUserId))
      .rejects
      .toThrow(/like not found/i);
  });

  it('should only remove specific user-post like combination', async () => {
    // Create another user and like
    const user2 = await db.insert(usersTable)
      .values({
        username: 'testuser2',
        email: 'test2@example.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();

    const like2 = await db.insert(likesTable)
      .values({
        post_id: testPostId,
        user_id: user2[0].id
      })
      .returning()
      .execute();

    // Remove first user's like
    await removeLike(testPostId, testUserId);

    // Verify first like is removed but second like remains
    const remainingLikes = await db.select()
      .from(likesTable)
      .where(eq(likesTable.post_id, testPostId))
      .execute();

    expect(remainingLikes).toHaveLength(1);
    expect(remainingLikes[0].user_id).toEqual(user2[0].id);
  });
});