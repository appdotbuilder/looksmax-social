import { db } from '../db';
import { postsTable } from '../db/schema';
import { type CreatePostInput, type Post } from '../schema';

export const createPost = async (input: CreatePostInput): Promise<Post> => {
  try {
    // Insert post record
    const result = await db.insert(postsTable)
      .values({
        user_id: input.user_id,
        content: input.content,
        image_urls: input.image_urls ? JSON.stringify(input.image_urls) : null,
      })
      .returning()
      .execute();

    const post = result[0];
    
    // Parse image_urls from JSON string back to array
    return {
      ...post,
      image_urls: post.image_urls ? JSON.parse(post.image_urls) : null,
    };
  } catch (error) {
    console.error('Post creation failed:', error);
    throw error;
  }
};