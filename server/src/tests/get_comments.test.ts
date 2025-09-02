import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, postsTable, commentsTable } from '../db/schema';
import { getCommentsByPostId } from '../handlers/get_comments';

describe('getCommentsByPostId', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch comments for a specific post', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        username: 'testuser',
        email: 'test@example.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    // Create test post
    const postResult = await db.insert(postsTable)
      .values({
        user_id: userId,
        content: 'Test post content',
        image_urls: null
      })
      .returning()
      .execute();

    const postId = postResult[0].id;

    // Create test comments
    await db.insert(commentsTable)
      .values([
        {
          post_id: postId,
          user_id: userId,
          content: 'First comment'
        },
        {
          post_id: postId,
          user_id: userId,
          content: 'Second comment'
        }
      ])
      .execute();

    const comments = await getCommentsByPostId(postId);

    expect(comments).toHaveLength(2);
    expect(comments[0].content).toEqual('First comment');
    expect(comments[1].content).toEqual('Second comment');
    expect(comments[0].post_id).toEqual(postId);
    expect(comments[1].post_id).toEqual(postId);
    expect(comments[0].user_id).toEqual(userId);
    expect(comments[1].user_id).toEqual(userId);
    expect(comments[0].id).toBeDefined();
    expect(comments[0].created_at).toBeInstanceOf(Date);
  });

  it('should return empty array when no comments exist for post', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        username: 'testuser',
        email: 'test@example.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    // Create test post
    const postResult = await db.insert(postsTable)
      .values({
        user_id: userId,
        content: 'Test post with no comments',
        image_urls: null
      })
      .returning()
      .execute();

    const postId = postResult[0].id;

    const comments = await getCommentsByPostId(postId);

    expect(comments).toHaveLength(0);
    expect(comments).toEqual([]);
  });

  it('should return empty array for non-existent post', async () => {
    const nonExistentPostId = 999999;

    const comments = await getCommentsByPostId(nonExistentPostId);

    expect(comments).toHaveLength(0);
    expect(comments).toEqual([]);
  });

  it('should only return comments for the specified post', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        username: 'testuser',
        email: 'test@example.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    // Create two test posts
    const postResults = await db.insert(postsTable)
      .values([
        {
          user_id: userId,
          content: 'First post',
          image_urls: null
        },
        {
          user_id: userId,
          content: 'Second post',
          image_urls: null
        }
      ])
      .returning()
      .execute();

    const post1Id = postResults[0].id;
    const post2Id = postResults[1].id;

    // Create comments for both posts
    await db.insert(commentsTable)
      .values([
        {
          post_id: post1Id,
          user_id: userId,
          content: 'Comment on first post'
        },
        {
          post_id: post2Id,
          user_id: userId,
          content: 'Comment on second post'
        },
        {
          post_id: post1Id,
          user_id: userId,
          content: 'Another comment on first post'
        }
      ])
      .execute();

    const post1Comments = await getCommentsByPostId(post1Id);
    const post2Comments = await getCommentsByPostId(post2Id);

    expect(post1Comments).toHaveLength(2);
    expect(post2Comments).toHaveLength(1);

    // Verify all comments belong to the correct post
    post1Comments.forEach(comment => {
      expect(comment.post_id).toEqual(post1Id);
    });

    post2Comments.forEach(comment => {
      expect(comment.post_id).toEqual(post2Id);
    });

    expect(post1Comments[0].content).toEqual('Comment on first post');
    expect(post1Comments[1].content).toEqual('Another comment on first post');
    expect(post2Comments[0].content).toEqual('Comment on second post');
  });

  it('should handle multiple comments from different users on same post', async () => {
    // Create test users
    const userResults = await db.insert(usersTable)
      .values([
        {
          username: 'user1',
          email: 'user1@example.com',
          profile_picture_url: null,
          bio: null
        },
        {
          username: 'user2',
          email: 'user2@example.com',
          profile_picture_url: null,
          bio: null
        }
      ])
      .returning()
      .execute();
    
    const user1Id = userResults[0].id;
    const user2Id = userResults[1].id;

    // Create test post
    const postResult = await db.insert(postsTable)
      .values({
        user_id: user1Id,
        content: 'Test post',
        image_urls: null
      })
      .returning()
      .execute();

    const postId = postResult[0].id;

    // Create comments from different users
    await db.insert(commentsTable)
      .values([
        {
          post_id: postId,
          user_id: user1Id,
          content: 'Comment from user1'
        },
        {
          post_id: postId,
          user_id: user2Id,
          content: 'Comment from user2'
        },
        {
          post_id: postId,
          user_id: user1Id,
          content: 'Another comment from user1'
        }
      ])
      .execute();

    const comments = await getCommentsByPostId(postId);

    expect(comments).toHaveLength(3);

    // Verify comments are from different users
    const user1Comments = comments.filter(c => c.user_id === user1Id);
    const user2Comments = comments.filter(c => c.user_id === user2Id);

    expect(user1Comments).toHaveLength(2);
    expect(user2Comments).toHaveLength(1);

    expect(user1Comments[0].content).toEqual('Comment from user1');
    expect(user1Comments[1].content).toEqual('Another comment from user1');
    expect(user2Comments[0].content).toEqual('Comment from user2');
  });
});