import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { postsTable, usersTable, followsTable } from '../db/schema';
import { getPosts, getPostById, getPostsByUserId, getFeedForUser } from '../handlers/get_posts';

describe('get_posts handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Test data
  const testUser1 = {
    username: 'testuser1',
    email: 'test1@example.com',
    profile_picture_url: null,
    bio: null,
  };

  const testUser2 = {
    username: 'testuser2',
    email: 'test2@example.com',
    profile_picture_url: null,
    bio: null,
  };

  const testUser3 = {
    username: 'testuser3',
    email: 'test3@example.com',
    profile_picture_url: null,
    bio: null,
  };

  describe('getPosts', () => {
    it('should return empty array when no posts exist', async () => {
      const posts = await getPosts();
      expect(posts).toEqual([]);
    });

    it('should return all posts ordered by created_at desc', async () => {
      // Create test user
      const userResult = await db.insert(usersTable)
        .values(testUser1)
        .returning()
        .execute();
      const user = userResult[0];

      // Create test posts
      const post1 = await db.insert(postsTable)
        .values({
          user_id: user.id,
          content: 'First post',
          image_urls: JSON.stringify(['https://example.com/image1.jpg'])
        })
        .returning()
        .execute();

      // Wait a bit to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));

      const post2 = await db.insert(postsTable)
        .values({
          user_id: user.id,
          content: 'Second post',
          image_urls: null
        })
        .returning()
        .execute();

      const posts = await getPosts();

      expect(posts).toHaveLength(2);
      expect(posts[0].content).toBe('Second post'); // Most recent first
      expect(posts[1].content).toBe('First post');
      expect(posts[0].image_urls).toBeNull();
      expect(posts[1].image_urls).toEqual(['https://example.com/image1.jpg']);
      expect(posts[0].created_at).toBeInstanceOf(Date);
      expect(posts[0].updated_at).toBeInstanceOf(Date);
    });

    it('should handle JSON parsing for image_urls correctly', async () => {
      const userResult = await db.insert(usersTable)
        .values(testUser1)
        .returning()
        .execute();
      const user = userResult[0];

      await db.insert(postsTable)
        .values({
          user_id: user.id,
          content: 'Post with multiple images',
          image_urls: JSON.stringify(['https://example.com/image1.jpg', 'https://example.com/image2.jpg'])
        })
        .execute();

      const posts = await getPosts();

      expect(posts).toHaveLength(1);
      expect(posts[0].image_urls).toEqual(['https://example.com/image1.jpg', 'https://example.com/image2.jpg']);
    });
  });

  describe('getPostById', () => {
    it('should return null when post does not exist', async () => {
      const post = await getPostById(999);
      expect(post).toBeNull();
    });

    it('should return specific post when it exists', async () => {
      const userResult = await db.insert(usersTable)
        .values(testUser1)
        .returning()
        .execute();
      const user = userResult[0];

      const postResult = await db.insert(postsTable)
        .values({
          user_id: user.id,
          content: 'Test post content',
          image_urls: JSON.stringify(['https://example.com/test.jpg'])
        })
        .returning()
        .execute();
      const createdPost = postResult[0];

      const post = await getPostById(createdPost.id);

      expect(post).not.toBeNull();
      expect(post!.id).toBe(createdPost.id);
      expect(post!.user_id).toBe(user.id);
      expect(post!.content).toBe('Test post content');
      expect(post!.image_urls).toEqual(['https://example.com/test.jpg']);
      expect(post!.created_at).toBeInstanceOf(Date);
      expect(post!.updated_at).toBeInstanceOf(Date);
    });

    it('should handle post with null image_urls', async () => {
      const userResult = await db.insert(usersTable)
        .values(testUser1)
        .returning()
        .execute();
      const user = userResult[0];

      const postResult = await db.insert(postsTable)
        .values({
          user_id: user.id,
          content: 'Post without images',
          image_urls: null
        })
        .returning()
        .execute();
      const createdPost = postResult[0];

      const post = await getPostById(createdPost.id);

      expect(post).not.toBeNull();
      expect(post!.image_urls).toBeNull();
    });
  });

  describe('getPostsByUserId', () => {
    it('should return empty array when user has no posts', async () => {
      const userResult = await db.insert(usersTable)
        .values(testUser1)
        .returning()
        .execute();
      const user = userResult[0];

      const posts = await getPostsByUserId(user.id);
      expect(posts).toEqual([]);
    });

    it('should return posts for specific user only', async () => {
      // Create two users
      const user1Result = await db.insert(usersTable)
        .values(testUser1)
        .returning()
        .execute();
      const user1 = user1Result[0];

      const user2Result = await db.insert(usersTable)
        .values(testUser2)
        .returning()
        .execute();
      const user2 = user2Result[0];

      // Create posts for both users
      await db.insert(postsTable)
        .values({
          user_id: user1.id,
          content: 'User 1 post 1',
          image_urls: null
        })
        .execute();

      await db.insert(postsTable)
        .values({
          user_id: user2.id,
          content: 'User 2 post 1',
          image_urls: null
        })
        .execute();

      await db.insert(postsTable)
        .values({
          user_id: user1.id,
          content: 'User 1 post 2',
          image_urls: null
        })
        .execute();

      const user1Posts = await getPostsByUserId(user1.id);
      const user2Posts = await getPostsByUserId(user2.id);

      expect(user1Posts).toHaveLength(2);
      expect(user2Posts).toHaveLength(1);
      expect(user1Posts[0].content).toBe('User 1 post 2'); // Most recent first
      expect(user1Posts[1].content).toBe('User 1 post 1');
      expect(user2Posts[0].content).toBe('User 2 post 1');

      // Verify all posts belong to correct user
      user1Posts.forEach(post => expect(post.user_id).toBe(user1.id));
      user2Posts.forEach(post => expect(post.user_id).toBe(user2.id));
    });

    it('should return posts ordered by created_at desc', async () => {
      const userResult = await db.insert(usersTable)
        .values(testUser1)
        .returning()
        .execute();
      const user = userResult[0];

      // Create multiple posts with slight delay
      await db.insert(postsTable)
        .values({
          user_id: user.id,
          content: 'First post',
          image_urls: null
        })
        .execute();

      await new Promise(resolve => setTimeout(resolve, 10));

      await db.insert(postsTable)
        .values({
          user_id: user.id,
          content: 'Second post',
          image_urls: null
        })
        .execute();

      await new Promise(resolve => setTimeout(resolve, 10));

      await db.insert(postsTable)
        .values({
          user_id: user.id,
          content: 'Third post',
          image_urls: null
        })
        .execute();

      const posts = await getPostsByUserId(user.id);

      expect(posts).toHaveLength(3);
      expect(posts[0].content).toBe('Third post');
      expect(posts[1].content).toBe('Second post');
      expect(posts[2].content).toBe('First post');
    });
  });

  describe('getFeedForUser', () => {
    it('should return empty array when user follows no one', async () => {
      const userResult = await db.insert(usersTable)
        .values(testUser1)
        .returning()
        .execute();
      const user = userResult[0];

      const feed = await getFeedForUser(user.id);
      expect(feed).toEqual([]);
    });

    it('should return posts from followed users only', async () => {
      // Create three users
      const user1Result = await db.insert(usersTable)
        .values(testUser1)
        .returning()
        .execute();
      const user1 = user1Result[0];

      const user2Result = await db.insert(usersTable)
        .values(testUser2)
        .returning()
        .execute();
      const user2 = user2Result[0];

      const user3Result = await db.insert(usersTable)
        .values(testUser3)
        .returning()
        .execute();
      const user3 = user3Result[0];

      // User 1 follows User 2 but not User 3
      await db.insert(followsTable)
        .values({
          follower_id: user1.id,
          following_id: user2.id
        })
        .execute();

      // Create posts for User 2 and User 3
      await db.insert(postsTable)
        .values({
          user_id: user2.id,
          content: 'User 2 post - should appear in feed',
          image_urls: JSON.stringify(['https://example.com/user2.jpg'])
        })
        .execute();

      await db.insert(postsTable)
        .values({
          user_id: user3.id,
          content: 'User 3 post - should NOT appear in feed',
          image_urls: null
        })
        .execute();

      // User 1's own post - should NOT appear in feed (not following self)
      await db.insert(postsTable)
        .values({
          user_id: user1.id,
          content: 'User 1 own post - should NOT appear in feed',
          image_urls: null
        })
        .execute();

      const feed = await getFeedForUser(user1.id);

      expect(feed).toHaveLength(1);
      expect(feed[0].content).toBe('User 2 post - should appear in feed');
      expect(feed[0].user_id).toBe(user2.id);
      expect(feed[0].image_urls).toEqual(['https://example.com/user2.jpg']);
    });

    it('should return posts from multiple followed users ordered by created_at desc', async () => {
      // Create three users
      const user1Result = await db.insert(usersTable)
        .values(testUser1)
        .returning()
        .execute();
      const user1 = user1Result[0];

      const user2Result = await db.insert(usersTable)
        .values(testUser2)
        .returning()
        .execute();
      const user2 = user2Result[0];

      const user3Result = await db.insert(usersTable)
        .values(testUser3)
        .returning()
        .execute();
      const user3 = user3Result[0];

      // User 1 follows both User 2 and User 3
      await db.insert(followsTable)
        .values([
          {
            follower_id: user1.id,
            following_id: user2.id
          },
          {
            follower_id: user1.id,
            following_id: user3.id
          }
        ])
        .execute();

      // Create posts with delays to ensure different timestamps
      await db.insert(postsTable)
        .values({
          user_id: user2.id,
          content: 'User 2 first post',
          image_urls: null
        })
        .execute();

      await new Promise(resolve => setTimeout(resolve, 10));

      await db.insert(postsTable)
        .values({
          user_id: user3.id,
          content: 'User 3 post',
          image_urls: null
        })
        .execute();

      await new Promise(resolve => setTimeout(resolve, 10));

      await db.insert(postsTable)
        .values({
          user_id: user2.id,
          content: 'User 2 second post',
          image_urls: null
        })
        .execute();

      const feed = await getFeedForUser(user1.id);

      expect(feed).toHaveLength(3);
      expect(feed[0].content).toBe('User 2 second post'); // Most recent
      expect(feed[1].content).toBe('User 3 post');
      expect(feed[2].content).toBe('User 2 first post'); // Oldest

      // Verify all posts are from followed users
      const feedUserIds = feed.map(post => post.user_id);
      expect(feedUserIds).toContain(user2.id);
      expect(feedUserIds).toContain(user3.id);
      expect(feedUserIds).not.toContain(user1.id);
    });

    it('should handle nonexistent user gracefully', async () => {
      const feed = await getFeedForUser(999);
      expect(feed).toEqual([]);
    });
  });
});