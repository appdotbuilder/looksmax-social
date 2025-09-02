import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { postsTable, usersTable } from '../db/schema';
import { type CreatePostInput } from '../schema';
import { createPost } from '../handlers/create_post';
import { eq } from 'drizzle-orm';

// Test user to use as prerequisite data
const testUser = {
  username: 'testuser',
  email: 'test@example.com',
  profile_picture_url: null,
  bio: null,
};

// Simple test input with text only
const textOnlyInput: CreatePostInput = {
  user_id: 1,
  content: 'This is a test post without images',
  image_urls: null,
};

// Test input with images
const postWithImagesInput: CreatePostInput = {
  user_id: 1,
  content: 'This is a test post with images',
  image_urls: [
    'https://example.com/image1.jpg',
    'https://example.com/image2.jpg'
  ],
};

describe('createPost', () => {
  beforeEach(async () => {
    await createDB();
    
    // Create test user first (foreign key requirement)
    await db.insert(usersTable)
      .values(testUser)
      .execute();
  });
  
  afterEach(resetDB);

  it('should create a post with text only', async () => {
    const result = await createPost(textOnlyInput);

    // Basic field validation
    expect(result.user_id).toEqual(1);
    expect(result.content).toEqual('This is a test post without images');
    expect(result.image_urls).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a post with images', async () => {
    const result = await createPost(postWithImagesInput);

    // Basic field validation
    expect(result.user_id).toEqual(1);
    expect(result.content).toEqual('This is a test post with images');
    expect(result.image_urls).toEqual([
      'https://example.com/image1.jpg',
      'https://example.com/image2.jpg'
    ]);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save post to database correctly', async () => {
    const result = await createPost(textOnlyInput);

    // Query the database to verify post was saved
    const posts = await db.select()
      .from(postsTable)
      .where(eq(postsTable.id, result.id))
      .execute();

    expect(posts).toHaveLength(1);
    expect(posts[0].user_id).toEqual(1);
    expect(posts[0].content).toEqual('This is a test post without images');
    expect(posts[0].image_urls).toBeNull();
    expect(posts[0].created_at).toBeInstanceOf(Date);
    expect(posts[0].updated_at).toBeInstanceOf(Date);
  });

  it('should save post with images to database correctly', async () => {
    const result = await createPost(postWithImagesInput);

    // Query the database to verify post was saved with correct JSON
    const posts = await db.select()
      .from(postsTable)
      .where(eq(postsTable.id, result.id))
      .execute();

    expect(posts).toHaveLength(1);
    expect(posts[0].user_id).toEqual(1);
    expect(posts[0].content).toEqual('This is a test post with images');
    
    // Verify JSON was stored correctly in database
    const storedImageUrls = JSON.parse(posts[0].image_urls!);
    expect(storedImageUrls).toEqual([
      'https://example.com/image1.jpg',
      'https://example.com/image2.jpg'
    ]);
  });

  it('should create multiple posts for same user', async () => {
    const post1 = await createPost(textOnlyInput);
    const post2 = await createPost(postWithImagesInput);

    expect(post1.id).not.toEqual(post2.id);
    expect(post1.user_id).toEqual(post2.user_id);
    expect(post1.content).not.toEqual(post2.content);
    
    // Verify both posts exist in database
    const posts = await db.select()
      .from(postsTable)
      .execute();
    
    expect(posts).toHaveLength(2);
  });

  it('should handle empty image array as null', async () => {
    const emptyImagesInput: CreatePostInput = {
      user_id: 1,
      content: 'Post with empty image array',
      image_urls: [],
    };

    const result = await createPost(emptyImagesInput);
    
    // Empty array should be stored as JSON, not null
    expect(result.image_urls).toEqual([]);
    
    // Verify in database
    const posts = await db.select()
      .from(postsTable)
      .where(eq(postsTable.id, result.id))
      .execute();
    
    const storedImageUrls = JSON.parse(posts[0].image_urls!);
    expect(storedImageUrls).toEqual([]);
  });

  it('should reject post creation for non-existent user', async () => {
    const invalidUserInput: CreatePostInput = {
      user_id: 999, // Non-existent user ID
      content: 'This should fail',
      image_urls: null,
    };

    // Should throw foreign key constraint error
    await expect(createPost(invalidUserInput)).rejects.toThrow(/violates foreign key constraint/i);
  });
});