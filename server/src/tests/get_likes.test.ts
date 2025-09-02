import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, postsTable, likesTable } from '../db/schema';
import { getLikesByPostId, getLikeCount } from '../handlers/get_likes';

describe('getLikes handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('getLikesByPostId', () => {
    it('should return empty array when no likes exist', async () => {
      // Create user and post but no likes
      const userResult = await db.insert(usersTable)
        .values({
          username: 'testuser',
          email: 'test@example.com',
        })
        .returning()
        .execute();

      const postResult = await db.insert(postsTable)
        .values({
          user_id: userResult[0].id,
          content: 'Test post'
        })
        .returning()
        .execute();

      const likes = await getLikesByPostId(postResult[0].id);
      expect(likes).toHaveLength(0);
    });

    it('should return all likes for a specific post', async () => {
      // Create test users
      const user1Result = await db.insert(usersTable)
        .values({
          username: 'user1',
          email: 'user1@example.com',
        })
        .returning()
        .execute();

      const user2Result = await db.insert(usersTable)
        .values({
          username: 'user2',
          email: 'user2@example.com',
        })
        .returning()
        .execute();

      // Create test post
      const postResult = await db.insert(postsTable)
        .values({
          user_id: user1Result[0].id,
          content: 'Test post for likes'
        })
        .returning()
        .execute();

      // Create likes
      const like1Result = await db.insert(likesTable)
        .values({
          post_id: postResult[0].id,
          user_id: user1Result[0].id
        })
        .returning()
        .execute();

      const like2Result = await db.insert(likesTable)
        .values({
          post_id: postResult[0].id,
          user_id: user2Result[0].id
        })
        .returning()
        .execute();

      const likes = await getLikesByPostId(postResult[0].id);

      expect(likes).toHaveLength(2);
      expect(likes[0].id).toEqual(like1Result[0].id);
      expect(likes[0].post_id).toEqual(postResult[0].id);
      expect(likes[0].user_id).toEqual(user1Result[0].id);
      expect(likes[0].created_at).toBeInstanceOf(Date);

      expect(likes[1].id).toEqual(like2Result[0].id);
      expect(likes[1].post_id).toEqual(postResult[0].id);
      expect(likes[1].user_id).toEqual(user2Result[0].id);
      expect(likes[1].created_at).toBeInstanceOf(Date);
    });

    it('should only return likes for the specified post', async () => {
      // Create test user
      const userResult = await db.insert(usersTable)
        .values({
          username: 'testuser',
          email: 'test@example.com',
        })
        .returning()
        .execute();

      // Create two test posts
      const post1Result = await db.insert(postsTable)
        .values({
          user_id: userResult[0].id,
          content: 'Post 1'
        })
        .returning()
        .execute();

      const post2Result = await db.insert(postsTable)
        .values({
          user_id: userResult[0].id,
          content: 'Post 2'
        })
        .returning()
        .execute();

      // Create likes for both posts
      await db.insert(likesTable)
        .values({
          post_id: post1Result[0].id,
          user_id: userResult[0].id
        })
        .execute();

      await db.insert(likesTable)
        .values({
          post_id: post2Result[0].id,
          user_id: userResult[0].id
        })
        .execute();

      const likes = await getLikesByPostId(post1Result[0].id);

      expect(likes).toHaveLength(1);
      expect(likes[0].post_id).toEqual(post1Result[0].id);
    });

    it('should handle non-existent post ID', async () => {
      const likes = await getLikesByPostId(999);
      expect(likes).toHaveLength(0);
    });
  });

  describe('getLikeCount', () => {
    it('should return 0 when no likes exist', async () => {
      // Create user and post but no likes
      const userResult = await db.insert(usersTable)
        .values({
          username: 'testuser',
          email: 'test@example.com',
        })
        .returning()
        .execute();

      const postResult = await db.insert(postsTable)
        .values({
          user_id: userResult[0].id,
          content: 'Test post'
        })
        .returning()
        .execute();

      const count = await getLikeCount(postResult[0].id);
      expect(count).toEqual(0);
    });

    it('should return correct count for multiple likes', async () => {
      // Create test users
      const user1Result = await db.insert(usersTable)
        .values({
          username: 'user1',
          email: 'user1@example.com',
        })
        .returning()
        .execute();

      const user2Result = await db.insert(usersTable)
        .values({
          username: 'user2',
          email: 'user2@example.com',
        })
        .returning()
        .execute();

      const user3Result = await db.insert(usersTable)
        .values({
          username: 'user3',
          email: 'user3@example.com',
        })
        .returning()
        .execute();

      // Create test post
      const postResult = await db.insert(postsTable)
        .values({
          user_id: user1Result[0].id,
          content: 'Popular post'
        })
        .returning()
        .execute();

      // Create multiple likes
      await db.insert(likesTable)
        .values([
          {
            post_id: postResult[0].id,
            user_id: user1Result[0].id
          },
          {
            post_id: postResult[0].id,
            user_id: user2Result[0].id
          },
          {
            post_id: postResult[0].id,
            user_id: user3Result[0].id
          }
        ])
        .execute();

      const count = await getLikeCount(postResult[0].id);
      expect(count).toEqual(3);
    });

    it('should return 0 for non-existent post ID', async () => {
      const count = await getLikeCount(999);
      expect(count).toEqual(0);
    });

    it('should only count likes for the specified post', async () => {
      // Create test users
      const user1Result = await db.insert(usersTable)
        .values({
          username: 'testuser1',
          email: 'test1@example.com',
        })
        .returning()
        .execute();

      const user2Result = await db.insert(usersTable)
        .values({
          username: 'testuser2',
          email: 'test2@example.com',
        })
        .returning()
        .execute();

      const user3Result = await db.insert(usersTable)
        .values({
          username: 'testuser3',
          email: 'test3@example.com',
        })
        .returning()
        .execute();

      // Create two test posts
      const post1Result = await db.insert(postsTable)
        .values({
          user_id: user1Result[0].id,
          content: 'Post 1'
        })
        .returning()
        .execute();

      const post2Result = await db.insert(postsTable)
        .values({
          user_id: user1Result[0].id,
          content: 'Post 2'
        })
        .returning()
        .execute();

      // Create likes for both posts (2 for post1, 1 for post2)
      await db.insert(likesTable)
        .values([
          {
            post_id: post1Result[0].id,
            user_id: user1Result[0].id
          },
          {
            post_id: post1Result[0].id,
            user_id: user2Result[0].id
          },
          {
            post_id: post2Result[0].id,
            user_id: user3Result[0].id
          }
        ])
        .execute();

      const count1 = await getLikeCount(post1Result[0].id);
      const count2 = await getLikeCount(post2Result[0].id);

      expect(count1).toEqual(2);
      expect(count2).toEqual(1);
    });
  });
});