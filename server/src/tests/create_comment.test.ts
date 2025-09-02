import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { commentsTable, usersTable, postsTable } from '../db/schema';
import { type CreateCommentInput } from '../schema';
import { createComment } from '../handlers/create_comment';
import { eq } from 'drizzle-orm';

describe('createComment', () => {
  let testUser: { id: number };
  let testPost: { id: number };

  beforeEach(async () => {
    await createDB();
    
    // Create test user first
    const userResult = await db.insert(usersTable)
      .values({
        username: 'testuser',
        email: 'test@example.com',
        profile_picture_url: null,
        bio: null
      })
      .returning()
      .execute();
    
    testUser = userResult[0];

    // Create test post
    const postResult = await db.insert(postsTable)
      .values({
        user_id: testUser.id,
        content: 'Test post content',
        image_urls: null
      })
      .returning()
      .execute();
    
    testPost = postResult[0];
  });

  afterEach(resetDB);

  const testInput: CreateCommentInput = {
    post_id: 1, // Will be overridden in tests
    user_id: 1, // Will be overridden in tests
    content: 'This is a test comment'
  };

  it('should create a comment', async () => {
    const input = {
      ...testInput,
      post_id: testPost.id,
      user_id: testUser.id
    };

    const result = await createComment(input);

    // Basic field validation
    expect(result.post_id).toEqual(testPost.id);
    expect(result.user_id).toEqual(testUser.id);
    expect(result.content).toEqual('This is a test comment');
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('number');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save comment to database', async () => {
    const input = {
      ...testInput,
      post_id: testPost.id,
      user_id: testUser.id
    };

    const result = await createComment(input);

    // Query database to verify comment was saved
    const comments = await db.select()
      .from(commentsTable)
      .where(eq(commentsTable.id, result.id))
      .execute();

    expect(comments).toHaveLength(1);
    expect(comments[0].post_id).toEqual(testPost.id);
    expect(comments[0].user_id).toEqual(testUser.id);
    expect(comments[0].content).toEqual('This is a test comment');
    expect(comments[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle long comment content', async () => {
    const longContent = 'A'.repeat(1000); // Maximum allowed length
    const input = {
      ...testInput,
      post_id: testPost.id,
      user_id: testUser.id,
      content: longContent
    };

    const result = await createComment(input);

    expect(result.content).toEqual(longContent);
    expect(result.content.length).toEqual(1000);
  });

  it('should throw error for non-existent post', async () => {
    const input = {
      ...testInput,
      post_id: 99999, // Non-existent post ID
      user_id: testUser.id
    };

    await expect(createComment(input)).rejects.toThrow(/violates foreign key constraint/i);
  });

  it('should throw error for non-existent user', async () => {
    const input = {
      ...testInput,
      post_id: testPost.id,
      user_id: 99999 // Non-existent user ID
    };

    await expect(createComment(input)).rejects.toThrow(/violates foreign key constraint/i);
  });
});